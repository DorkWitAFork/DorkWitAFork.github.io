import { expect, test } from '@playwright/test'

test.afterEach(async ({ page }) => { expect(await page.pageErrors()).toEqual([]) })

test('written practice works without local AI, resumes drafts, and preserves the objective attempt', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', { value: undefined, configurable: true })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Permission denied') } }, configurable: true })
  })
  await page.setViewportSize({ width: 320, height: 850 })
  await page.goto('/#/student/csc179/final')
  const choice = page.getByRole('radio', { name: 'It exchanges information across its boundary' })
  await choice.check()
  const scoredSave = await page.evaluate(() => localStorage.getItem('csc179-final-v1'))
  await page.getByRole('link', { name: 'Written practice', exact: true }).click()
  await expect(page).toHaveURL('/#/student/csc179/written')
  await expect(page).toHaveTitle(/CSC 179 Written Practice/)
  await page.getByText('Set up your own AI provider', { exact: true }).click()
  const guide = page.locator('.written-setup')
  for (const [label, variable, command] of [['OpenAI', 'OPENAI_API_KEY', 'dev:openai'], ['Anthropic Claude', 'ANTHROPIC_API_KEY', 'dev:claude'], ['Google Gemini', 'GEMINI_API_KEY', 'dev:gemini']]) {
    await guide.getByRole('combobox').selectOption({ label })
    await expect(guide.getByText(`${variable}=your-key-here`, { exact: true })).toBeVisible()
    await expect(guide.getByText(`npm run ${command}`, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: `Check with ${label}`, exact: true })).toHaveCount(0)
  }
  await expect(guide.getByRole('textbox')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByText('Set up your own AI provider', { exact: true }).click()
  const lecture = page.getByRole('combobox', { name: 'Lecture', exact: true })
  await expect(lecture.locator('option')).toHaveCount(9)
  await lecture.selectOption({ label: '9. Path testing' })
  await page.getByRole('combobox', { name: 'Study guide question' }).selectOption('9.3')
  await expect(page.getByRole('button', { name: 'Next question' })).toBeDisabled()
  const draft = page.getByRole('textbox', { name: 'Your written answer' })
  const response = 'An unchanged x cannot be both negative and at least ten on the same run.'
  await draft.fill(response)
  await expect(page.getByText(/1 of 3 responses drafted in Lecture 9/)).toBeVisible()
  await page.getByText('Check your answer against the rubric').click()
  await expect(page.getByRole('listitem').filter({ hasText: 'It is a path present in the graph' })).toBeVisible()
  await expect(page.getByText(/On-device AI is unavailable/)).toBeVisible()
  await page.getByText('Use a grading prompt in another AI tool', { exact: true }).click()
  const gradingPrompt = page.getByRole('textbox', { name: 'Grading prompt' })
  await expect(gradingPrompt).toHaveValue(/What is an infeasible path/)
  expect(await gradingPrompt.inputValue()).toContain(response)
  await page.getByRole('button', { name: 'Copy grading prompt' }).click()
  await expect(page.getByText(/copy it manually/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.reload()
  await expect(draft).toHaveValue(response)
  await page.getByRole('button', { name: 'Previous question' }).click()
  await expect(draft).toHaveValue('')
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(draft).toHaveValue(response)
  await page.getByRole('link', { name: 'Return to the scored practice exam' }).click()
  await expect(choice).toBeChecked()
  expect(await page.evaluate(() => localStorage.getItem('csc179-final-v1'))).toBe(scoredSave)
})

test('local AI feedback is opt-in, saved for its answer, and invalidated on revision', async ({ page }) => {
  // Exercise the browser API contract without downloading a model onto CI runners.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', { configurable: true, value: {
      availability: async () => 'available',
      create: async () => ({ destroy() {}, prompt: async (raw: string) => {
        const { rubric, studentAnswer } = JSON.parse(raw) as { rubric: string[]; studentAnswer: string }
        if (studentAnswer === 'pending') await new Promise<void>(resolve => window.addEventListener('finish-check', () => resolve(), { once: true }))
        return JSON.stringify({ checks: rubric.map((_, i) => ({ mark: i === 0 ? 'Met' : 'Partial', note: `Comment on point ${i + 1}.` })), nextStep: 'Contrast static and dynamic models.' })
      } }),
    } })
  })
  await page.goto('/#/student/csc179/written')
  const draft = page.getByRole('textbox', { name: 'Your written answer' })
  const check = page.getByRole('button', { name: 'Check with on-device AI' })
  const review = page.getByRole('region', { name: 'AI practice assessment' })
  await expect(check).toBeDisabled()
  await draft.fill('Open systems exchange information across their boundaries.')
  await check.click()
  await expect(review).toContainText('1 of 3 rubric points met')
  await expect(review).toContainText('Contrast static and dynamic models.')
  await page.reload()
  await expect(review).toBeVisible()
  await draft.fill('pending')
  await expect(review).toHaveCount(0)
  await check.click()
  await expect(page.getByRole('button', { name: 'Cancel AI check' })).toBeVisible()
  await draft.fill('My revised response.')
  await page.evaluate(() => window.dispatchEvent(new Event('finish-check')))
  await expect(check).toBeEnabled()
  await expect(review).toHaveCount(0)
  await page.reload()
  await expect(draft).toHaveValue('My revised response.')
  await expect(review).toHaveCount(0)
})

test('a refused model download leaves the written answer available for rubric review', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'LanguageModel', { configurable: true, value: {
    availability: async () => 'downloadable',
    create: async () => { sessionStorage.setItem('model-requested', 'yes'); throw new DOMException('Download refused', 'NotAllowedError') },
  } }))
  await page.goto('/#/student/csc179/written')
  const download = page.getByRole('button', { name: 'Download model and check answer' })
  await expect(download).toBeDisabled()
  const draft = page.getByRole('textbox', { name: 'Your written answer' })
  await draft.fill('A conceptual system represents the real system.')
  expect(await page.evaluate(() => sessionStorage.getItem('model-requested'))).toBeNull()
  await download.click()
  await expect(page.getByText(/The AI could not finish this check/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'AI practice assessment' })).toHaveCount(0)
  await expect(draft).toHaveValue('A conceptual system represents the real system.')
  await page.getByText('Check your answer against the rubric').click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Conceptual and physical distinguish' })).toBeVisible()
})
