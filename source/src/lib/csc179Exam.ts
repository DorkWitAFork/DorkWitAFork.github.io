import { testingTopics, type TestingQuestion } from '../data/csc179Final'
import { alternateQuestions } from '../data/csc179Formats'
import { answerMatches } from './answerMatches'

export const testingStorageKey = 'csc179-final-v1'
export const examQuestions = testingTopics.flatMap(topic => topic.questions)
export const fullExam = 'full'
export type TestingAttempt = {
  answers: Record<string, string>
  graded: boolean
  order: string[]
  choiceOrder: Record<string, number[]>
  formats: Record<string, TestingQuestion['kind']>
}
type TestingSession = { scope: string; examTopic: string; attempts: Record<string, TestingAttempt> }

const alternatives = new Map(alternateQuestions.map(q => [`${q.id}:${q.kind}`, q]))

// Missing formats belong to older attempts, whose answers refer to the original questions.
export function questionVersion(q: TestingQuestion, kind: unknown) {
  return typeof kind === 'string' ? alternatives.get(`${q.id}:${kind}`) ?? q : q
}

function shuffled<T>(items: Iterable<T>): T[] {
  const order = [...items]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function newTestingAttempt(scope = fullExam, previous?: TestingAttempt): TestingAttempt {
  const topics = scope === fullExam ? testingTopics : testingTopics.filter(t => t.id === scope)
  const order = shuffled(topics.flatMap(t => t.questions.map(q => q.id)))
  const formats: TestingAttempt['formats'] = {}
  const choiceOrder: TestingAttempt['choiceOrder'] = {}
  for (const { questions } of topics) {
    // Shuffle the topic's existing 8/4/3 mix independently of question order.
    const kinds = shuffled(questions.map(q => q.kind))
    if (previous && questions.every((q, i) => kinds[i] === (previous.formats[q.id] ?? q.kind))) {
      kinds.push(kinds.shift()!)
    }
    questions.forEach((base, i) => {
      const q = questionVersion(base, kinds[i])
      formats[q.id] = q.kind
      if (q.kind === 'choice') choiceOrder[q.id] = shuffled(q.choices.keys())
    })
  }
  return { order, formats, choiceOrder, answers: {}, graded: false }
}

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function restoreOrder<T>(current: Iterable<T>, saved: unknown): T[] {
  const allowed = new Set(current)
  const known = Array.isArray(saved) ? saved.filter((item): item is T => allowed.has(item)) : []
  return [...new Set([...known, ...allowed])]
}

function restoreAttempt(scope: string, questions: TestingQuestion[], raw: unknown): TestingAttempt {
  const data = record(raw)
  const saved = record(data.answers)
  const savedFormats = record(data.formats)
  const formats: TestingAttempt['formats'] = {}
  const savedChoices = record(data.choiceOrder)
  const choiceOrder: TestingAttempt['choiceOrder'] = {}
  const answers: Record<string, string> = {}
  for (const base of questions) {
    const q = questionVersion(base, savedFormats[base.id])
    if (q.kind === savedFormats[q.id]) formats[q.id] = q.kind
    const value = saved[q.id]
    if (typeof value === 'string' && value.trim() && (q.kind === 'blank' || q.choices.includes(value))) answers[q.id] = value
    if (q.kind === 'choice' && Array.isArray(savedChoices[q.id])) choiceOrder[q.id] = restoreOrder(q.choices.keys(), savedChoices[q.id])
  }
  const answered = Object.keys(answers).length > 0
  if (!answered && !Array.isArray(data.order)) return newTestingAttempt(scope)

  const order = restoreOrder(questions.map(q => q.id), data.order)
  return { order, formats, choiceOrder, answers, graded: answered && data.graded === true }
}

export function readTestingSession(): TestingSession {
  let data: Record<string, unknown> = {}
  try {
    data = record(JSON.parse(localStorage.getItem(testingStorageKey) ?? 'null'))
  } catch { /* An unavailable store or malformed draft must not block the exam. */ }

  const saved = record(data.attempts)
  // Before section practice, this key held a single full-exam attempt with a `topic` field.
  const attempts: Record<string, TestingAttempt> = { [fullExam]: restoreAttempt(fullExam, examQuestions, saved[fullExam] ?? data) }
  const examTopic = testingTopics.find(t => t.id === (data.examTopic ?? data.topic))?.id ?? testingTopics[0].id
  const scope = testingTopics.find(t => t.id === data.scope)?.id ?? fullExam
  for (const t of testingTopics) {
    if (saved[t.id] || t.id === scope) attempts[t.id] = restoreAttempt(t.id, t.questions, saved[t.id])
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
