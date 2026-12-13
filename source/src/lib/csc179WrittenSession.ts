import { writtenLectures } from '../data/csc179Written'
import { answerLimit, readFeedback, type WrittenFeedback } from './csc179Rubric'

export const writtenStorageKey = 'csc179-written-v1'
export const writtenQuestions = writtenLectures.flatMap(lecture => lecture.questions)
export type WrittenDraft = { text: string; feedback?: WrittenFeedback }
type WrittenSession = { current: string; drafts: Record<string, WrittenDraft> }

export function readWrittenSession(): WrittenSession {
  const fresh: WrittenSession = { current: writtenQuestions[0].id, drafts: {} }
  try {
    const data = JSON.parse(localStorage.getItem(writtenStorageKey) ?? 'null')
    for (const q of writtenQuestions) {
      if (data?.current === q.id) fresh.current = q.id
      const draft = data?.drafts?.[q.id]
      if (typeof draft?.text === 'string' && draft.text.length <= answerLimit) {
        fresh.drafts[q.id] = { text: draft.text, feedback: draft.text.trim() ? readFeedback(draft.feedback, q) : undefined }
      }
    }
  } catch { /* Storage can be disabled or contain an older, unreadable draft. */ }
  return fresh
}
