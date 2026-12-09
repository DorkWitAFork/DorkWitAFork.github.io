import { testingTopics, type TestingQuestion } from '../data/csc179Final'
import { answerMatches } from './answerMatches'

export const testingStorageKey = 'csc179-final-v1'
export const examQuestions = testingTopics.flatMap(topic => topic.questions)
export type TestingAttempt = { topic: string; answers: Record<string, string>; graded: boolean }

export function newTestingAttempt(): TestingAttempt {
  return { topic: testingTopics[0].id, answers: {}, graded: false }
}

export function readTestingAttempt(): TestingAttempt {
  const fresh = newTestingAttempt()
  try {
    const raw = localStorage.getItem(testingStorageKey)
    if (!raw) return fresh
    const data = JSON.parse(raw)
    if (!data || typeof data.answers !== 'object' || !data.answers) return fresh
    for (const q of examQuestions) {
      const value = data.answers[q.id]
      if (typeof value === 'string' && value.trim() && (q.kind === 'blank' || q.choices.includes(value))) fresh.answers[q.id] = value
    }
    if (testingTopics.some(t => t.id === data.topic)) fresh.topic = data.topic
    fresh.graded = data.graded === true && Object.keys(fresh.answers).length > 0
  } catch { /* An unavailable store or malformed draft must not block the exam. */ }
  return fresh
}

export function isCorrect(q: TestingQuestion, response = '') {
  return !!response.trim() && answerMatches(response, q.accepted)
}

export function scoreTestingQuestions(questions: TestingQuestion[], answers: TestingAttempt['answers']) {
  return {
    answered: questions.filter(q => answers[q.id]?.trim()).length,
    correct: questions.filter(q => isCorrect(q, answers[q.id])).length,
    total: questions.length,
  }
}
