import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { gradingProviders } from '../src/data/csc179Providers'

for (const provider of gradingProviders) test(`${provider.label} checks an answer through localhost without exposing the credential`, async ({ page }) => {
  const originalFetch = globalThis.fetch
  const originalKey = process.env[provider.keyVar]
  const fixtureKey = 'offline-csc179-grader-fixture'
  let calls = 0
  // Use the real personal server; replace only its paid API call in this test worker.
  process.env[provider.keyVar] = fixtureKey
  globalThis.fetch = async (url, options) => {
    const target = new URL(url instanceof Request ? url.url : url)
    if (target.hostname === '127.0.0.1' || target.hostname === 'localhost') return originalFetch(url, options)
    calls++
    const headers = new Headers(options?.headers)
    const body = JSON.parse(String(options?.body))
    let input: string
    switch (provider.id) {
      case 'openai':
        expect(target.href).toBe('https://api.openai.com/v1/responses')
        expect(headers.get('authorization')).toBe(`Bearer ${fixtureKey}`)
        input = body.input
        break
      case 'claude':
        expect(target.href).toBe('https://api.anthropic.com/v1/messages')
        expect(headers.get('x-api-key')).toBe(fixtureKey)
        expect(body.output_config.format.schema.properties.checks).not.toHaveProperty('maxItems')
        input = body.messages[0].content
        break
      case 'gemini':
        expect(target.origin).toBe('https://generativelanguage.googleapis.com')
        expect(target.pathname).toMatch(/^\/v1beta\/models\/[^/]+:generateContent$/)
        expect(headers.get('x-goog-api-key')).toBe(fixtureKey)
        expect(body.generationConfig.responseJsonSchema.required).toContain('checks')
        input = body.contents[0].parts[0].text
        break
    }
    const { rubric, studentAnswer } = JSON.parse(input)
    expect(studentAnswer).toBe('A static model describes one instant.')
    const text = JSON.stringify({ checks: rubric.map(() => ({ mark: 'Partial', note: 'Explain one more distinction.' })), nextStep: 'Compare open and closed systems.' })
    if (provider.id === 'claude') return Response.json({ stop_reason: 'end_turn', content: [{ type: 'text', text }] })
    if (provider.id === 'gemini') return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] })
    return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }] })
  }
  let server
  try {
    server = await createServer({ configFile: 'scripts/personal.vite.mjs', mode: provider.id, cacheDir: 'node_modules/.vite-personal-test', server: { port: 4174, strictPort: false }, logLevel: 'error' })
    await server.listen()
    const url = server.resolvedUrls!.local[0]
    expect(new URL(url).hostname).toBe('127.0.0.1')
    await page.goto(`${url}#/student/csc179/written`)
    const grade = page.getByRole('button', { name: `Check with ${provider.label}`, exact: true })
    await expect(grade).toBeDisabled()
    await page.getByRole('textbox', { name: 'Your written answer' }).fill('A static model describes one instant.')
    expect(calls).toBe(0)
    const posted = page.waitForRequest(request => request.url() === `${url}api/csc179/grade`)
    await grade.click()
    const request = await posted
    expect(request.postDataJSON()).toEqual({ questionId: '1.1', answer: 'A static model describes one instant.' })
    expect(await request.headerValue('authorization')).toBeNull()
    await expect(page.getByRole('region', { name: 'AI practice assessment' })).toContainText('Compare open and closed systems.')
    await page.reload()
    await expect(page.getByRole('region', { name: 'AI practice assessment' })).toBeVisible()
    expect(calls).toBe(1)
    const client = await page.request.get(`${url}src/components/Csc179WrittenPractice.tsx`)
    expect(await client.text()).not.toContain(fixtureKey)
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(fixtureKey)
    expect(await page.pageErrors()).toEqual([])
  } finally {
    await server?.close()
    globalThis.fetch = originalFetch
    if (originalKey === undefined) delete process.env[provider.keyVar]
    else process.env[provider.keyVar] = originalKey
  }
})
