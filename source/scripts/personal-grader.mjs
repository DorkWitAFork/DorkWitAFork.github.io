import { writtenLectures } from '../src/data/csc179Written.ts'
import { answerLimit, readFeedback } from '../src/lib/csc179Rubric.ts'
import { rubricRequest } from './grading-providers.mjs'

const questions = new Map(writtenLectures.flatMap(l => l.questions.map(q => [q.id, q])))

// This middleware is mounted only by the personal, loopback-only dev server.
export function personalGrader(settings) {
  const { label, modelVar } = settings
  let busy = false
  return async (req, res, next) => {
    if (req.url !== '/api/csc179/grade') return next()
    const send = (status, body) => {
      if (!res.destroyed) res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(body))
    }
    const fail = (status, error) => send(status, { error })
    const { host, origin } = req.headers
    const port = req.socket.localPort
    if (req.method !== 'POST') return fail(405, 'Use POST to check an answer.')
    if (req.socket.remoteAddress !== '127.0.0.1' || ![`127.0.0.1:${port}`, `localhost:${port}`].includes(host) || origin !== `http://${host}`) {
      return fail(403, 'Open the written practice on the personal server to use this grader.')
    }
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return fail(415, 'Expected a JSON answer.')

    let body
    try {
      const chunks = []
      let bytes = 0
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length
        if (bytes > 64 * 1024) { req.resume(); return fail(413, 'The submitted answer is too large.') }
        chunks.push(chunk)
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch { return fail(400, 'The answer request could not be read.') }
    const question = questions.get(body?.questionId)
    if (!question || typeof body?.answer !== 'string' || !body.answer.trim() || body.answer.length > answerLimit) {
      return fail(400, `Choose a study-guide question and write an answer of up to ${answerLimit} characters.`)
    }
    if (res.destroyed) return
    if (busy) return fail(429, 'Another answer is being checked. Wait for it to finish.')
    busy = true
    const disconnect = new AbortController()
    res.once('close', () => disconnect.abort())
    const signal = AbortSignal.any([disconnect.signal, AbortSignal.timeout(60_000)])
    try {
      const { url, headers, payload, output } = rubricRequest(settings, question, body.answer)
      const upstream = await fetch(url, {
        method: 'POST', redirect: 'error', signal,
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      if (!upstream.ok) {
        await upstream.body?.cancel()
        if (upstream.status === 401 || upstream.status === 403) return fail(502, `${label} denied access. Check your API key and model permissions, then restart the personal server.`)
        if (upstream.status === 429) return fail(429, `${label} reported a usage or rate limit. Check your API billing and limits before retrying.`)
        if (upstream.status === 404) return fail(502, `The configured model is unavailable. Check ${modelVar} and restart the personal server.`)
        return fail(502, `${label} could not complete this request. Your draft is still here.`)
      }
      const text = output(await upstream.json())
      const result = text && readFeedback(JSON.parse(text), question)
      if (!result) return fail(502, `${label} did not return complete rubric feedback. Your draft is still here.`)
      send(200, result)
    } catch {
      fail(signal.aborted ? 504 : 502, signal.aborted ? 'The grading request timed out or was cancelled.' : `The personal server could not read a complete response from ${label}.`)
    } finally { busy = false }
  }
}
