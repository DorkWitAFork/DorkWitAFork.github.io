import type { WrittenQuestion } from '../data/csc179Written'
import { answerLimit, feedbackSchema, graderInstructions, readFeedback, submission } from './csc179Rubric'

const englishText = [{ type: 'text', languages: ['en'] }]
const languages = { expectedInputs: englishText, expectedOutputs: englishText }
export type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable'
type LocalModel = {
  availability(options: typeof languages): Promise<Availability>
  create(options: typeof languages & {
    initialPrompts: { role: 'system'; content: string }[]; signal: AbortSignal
    monitor: (monitor: EventTarget) => void
  }): Promise<{ prompt(input: string, options: { signal: AbortSignal; responseConstraint: object }): Promise<string>; destroy(): void }>
}
const model = () => (window as Window & { LanguageModel?: LocalModel }).LanguageModel

export async function localGraderAvailability(): Promise<Availability> {
  try { return await model()?.availability(languages) ?? 'unavailable' }
  catch { return 'unavailable' }
}

export async function gradeWrittenAnswer(q: WrittenQuestion, answer: string, signal: AbortSignal, progress: (fraction: number) => void) {
  const api = model()
  if (!api || !answer.trim() || answer.length > answerLimit) throw new Error('Cannot start this AI check.')
  const session = await api.create({
    ...languages, signal, initialPrompts: [{ role: 'system', content: graderInstructions }],
    monitor: m => m.addEventListener('downloadprogress', e => progress((e as ProgressEvent).loaded)),
  })
  try {
    signal.throwIfAborted()
    const text = await session.prompt(submission(q, answer), { signal, responseConstraint: feedbackSchema(q) })
    const result = readFeedback(JSON.parse(text), q)
    if (!result) throw new Error('Incomplete rubric feedback.')
    return result
  } finally { session.destroy() }
}

export async function checkWithPersonalServer(q: WrittenQuestion, answer: string, signal: AbortSignal) {
  const response = await fetch('/api/csc179/grade', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', redirect: 'error',
    body: JSON.stringify({ questionId: q.id, answer }), signal,
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('The personal grader is unavailable. Restart the local server for your provider.')
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'The personal grader could not finish this check.')
  const result = readFeedback(data, q)
  if (!result) throw new Error('The personal grader did not return complete rubric feedback.')
  return result
}
