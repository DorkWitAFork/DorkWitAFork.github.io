// @vitest-environment node
import { createServer } from 'node:http'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { personalGrader } from './personal-grader.mjs'
import { graderSettings, rubricRequest } from './grading-providers.mjs'
import { writtenLectures } from '../src/data/csc179Written.ts'

const question = writtenLectures[0].questions[0]
const answer = { questionId: question.id, answer: 'An open system exchanges information with its environment.' }
const feedback = { checks: question.rubric.map(() => ({ mark: 'Partial', note: 'Explain the distinction.' })), nextStep: 'Compare the other types.' }
const vendorReply = () => Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(feedback) }] }] })
const requestLocal = globalThis.fetch
const upstream = vi.fn()
const handler = personalGrader(graderSettings('openai', { OPENAI_API_KEY: 'test-only', OPENAI_MODEL: 'test-model' }))
const server = createServer((req, res) => handler(req, res, () => res.writeHead(404).end()))
let origin
const post = (body = answer, headers = {}) => requestLocal(`${origin}/api/csc179/grade`, {
  method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
})

beforeAll(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${server.address().port}`
})
beforeEach(() => { upstream.mockReset(); vi.stubGlobal('fetch', upstream) })
afterEach(() => vi.unstubAllGlobals())
afterAll(() => new Promise(resolve => server.close(resolve)))

describe('personal CSC 179 grader', () => {
  it('loads only the selected provider’s credentials and model', () => {
    const file = vi.fn(() => ({ OPENAI_API_KEY: 'openai-only', ANTHROPIC_API_KEY: 'claude-only', ANTHROPIC_MODEL: 'file-model' }))
    expect(graderSettings('claude', { OPENAI_API_KEY: 'unrelated', ANTHROPIC_MODEL: 'override' }, file)).toMatchObject({ key: 'claude-only', model: 'override' })
    expect(() => graderSettings('gemini', { OPENAI_API_KEY: 'unrelated' }, file)).toThrow(/Set GEMINI_API_KEY/)
    expect(() => graderSettings('unknown', {}, file)).toThrow(/Choose npm run/)
    file.mockClear()
    expect(graderSettings('openai', { OPENAI_API_KEY: 'shell-key' }, file)).toMatchObject({ key: 'shell-key', model: 'gpt-5.4-mini' })
    expect(file).not.toHaveBeenCalled()
  })

  it('does not treat truncated, refused or blocked provider replies as assessments', () => {
    const text = JSON.stringify(feedback)
    const claude = rubricRequest({ id: 'claude', key: 'fixture', model: 'test' }, question, answer.answer)
    expect(claude.output({ stop_reason: 'max_tokens', content: [{ type: 'text', text }] })).toBeFalsy()
    expect(claude.output({ stop_reason: 'refusal', content: [{ type: 'text', text }] })).toBeFalsy()
    const gemini = rubricRequest({ id: 'gemini', key: 'fixture', model: 'test' }, question, answer.answer)
    expect(gemini.output({ candidates: [{ finishReason: 'SAFETY', content: { parts: [{ text }] } }] })).toBeFalsy()
    expect(gemini.output({ promptFeedback: { blockReason: 'OTHER' } })).toBeFalsy()
  })

  it('checks one known answer against the server’s rubric and returns just the feedback', async () => {
    upstream.mockResolvedValue(vendorReply())
    const reply = await post({ ...answer, rubric: ['Not a course rubric'], model: 'ignored' })
    expect(reply.status).toBe(200)
    expect(await reply.json()).toEqual(feedback)
    const [url, options] = upstream.mock.calls[0]
    expect(url).toBe('https://api.openai.com/v1/responses')
    expect(options.headers.Authorization).toBe('Bearer test-only')
    const payload = JSON.parse(options.body)
    expect(payload).toMatchObject({ store: false, model: 'test-model', text: { format: { type: 'json_schema', strict: true } } })
    expect(JSON.parse(payload.input)).toEqual({ question: question.prompt, rubric: question.rubric, studentAnswer: answer.answer })
  })

  it('requires a same-origin JSON request and a bounded answer before calling OpenAI', async () => {
    expect((await requestLocal(`${origin}/api/csc179/grade`)).status).toBe(405)
    expect((await post(answer, { origin: 'https://example.org' })).status).toBe(403)
    expect((await post(answer, { origin: '' })).status).toBe(403)
    expect((await post(answer, { 'content-type': 'text/plain' })).status).toBe(415)
    expect((await post({ ...answer, questionId: 'unknown' })).status).toBe(400)
    expect((await post({ ...answer, answer: ' ' })).status).toBe(400)
    expect((await post({ ...answer, answer: 'a'.repeat(8001) })).status).toBe(400)
    expect((await post({ ...answer, answer: 'a'.repeat(66000) })).status).toBe(413)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('keeps upstream errors private and does not award a grade for an incomplete response', async () => {
    upstream.mockResolvedValueOnce(new Response('private upstream details', { status: 401 }))
    const denied = await post()
    expect(denied.status).toBe(502)
    expect((await denied.json()).error).toMatch(/OpenAI denied access/)
    upstream.mockResolvedValueOnce(new Response(null, { status: 429 }))
    expect((await post()).status).toBe(429)
    upstream.mockResolvedValueOnce(Response.json({ status: 'incomplete', output: [] }))
    expect((await post()).status).toBe(502)
  })

  it('does not bill a second concurrent check and releases the first on disconnect', async () => {
    const started = Promise.withResolvers()
    const aborted = Promise.withResolvers()
    upstream.mockImplementationOnce((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => { reject(signal.reason); aborted.resolve() }, { once: true })
      started.resolve()
    }))
    const controller = new AbortController()
    const first = requestLocal(`${origin}/api/csc179/grade`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(answer), signal: controller.signal })
    try {
      await started.promise
      expect((await post()).status).toBe(429)
      expect(upstream).toHaveBeenCalledOnce()
    } finally { controller.abort(); await first.catch(() => {}); await aborted.promise }
    upstream.mockResolvedValueOnce(vendorReply())
    expect((await post()).status).toBe(200)
  })
})
