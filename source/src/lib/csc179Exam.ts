import { testingTopics, type TestingQuestion } from '../data/csc179Final'
import { answerMatches } from './answerMatches'

export const testingStorageKey = 'csc179-final-v1'
export const examQuestions = testingTopics.flatMap(topic => topic.questions)
export const fullExam = 'full'
export type TestingAttempt = { answers: Record<string, string>; graded: boolean; order: string[]; choiceOrder: Record<string, number[]> }
type TestingSession = { scope: string; examTopic: string; attempts: Record<string, TestingAttempt> }

function shuffled<T>(items: Iterable<T>): T[] {
  const order = [...items]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function newTestingAttempt(questions: TestingQuestion[]): TestingAttempt {
  const order = shuffled(questions.map(q => q.id))
  const choiceOrder: TestingAttempt['choiceOrder'] = {}
  for (const q of questions) {
    if (q.kind === 'choice') choiceOrder[q.id] = shuffled(q.choices.keys())
  }
  return { order, choiceOrder, answers: {}, graded: false }
}

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function restoreOrder<T>(current: Iterable<T>, saved: unknown): T[] {
  const allowed = new Set(current)
  const known = Array.isArray(saved) ? saved.filter((item): item is T => allowed.has(item)) : []
  return [...new Set([...known, ...allowed])]
}

function restoreAttempt(questions: TestingQuestion[], raw: unknown): TestingAttempt {
  const data = record(raw)
  const saved = record(data.answers)
  const savedChoices = record(data.choiceOrder)
  const choiceOrder: TestingAttempt['choiceOrder'] = {}
  const answers: Record<string, string> = {}
  for (const q of questions) {
    const value = saved[q.id]
    if (typeof value === 'string' && value.trim() && (q.kind === 'blank' || q.choices.includes(value))) answers[q.id] = value
    if (q.kind === 'choice' && Array.isArray(savedChoices[q.id])) choiceOrder[q.id] = restoreOrder(q.choices.keys(), savedChoices[q.id])
  }
  const answered = Object.keys(answers).length > 0
  if (!answered && !Array.isArray(data.order)) return newTestingAttempt(questions)

  const order = restoreOrder(questions.map(q => q.id), data.order)
  return { order, choiceOrder, answers, graded: answered && data.graded === true }
}

export function readTestingSession(): TestingSession {
  let data: Record<string, unknown> = {}
  try {
    data = record(JSON.parse(localStorage.getItem(testingStorageKey) ?? 'null'))
  } catch { /* An unavailable store or malformed draft must not block the exam. */ }

  const saved = record(data.attempts)
  // Before section practice, this key held a single full-exam attempt with a `topic` field.
  const attempts: Record<string, TestingAttempt> = { [fullExam]: restoreAttempt(examQuestions, saved[fullExam] ?? data) }
  const examTopic = testingTopics.find(t => t.id === (data.examTopic ?? data.topic))?.id ?? testingTopics[0].id
  const scope = testingTopics.find(t => t.id === data.scope)?.id ?? fullExam
  for (const t of testingTopics) {
    if (saved[t.id] || t.id === scope) attempts[t.id] = restoreAttempt(t.questions, saved[t.id])
  }
  return { scope, examTopic, attempts }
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
