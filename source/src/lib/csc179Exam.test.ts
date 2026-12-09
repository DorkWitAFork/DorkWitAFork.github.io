import { afterEach, describe, expect, it, vi } from 'vitest'
import { testingTopics } from '../data/csc179Final'
import { examQuestions, isCorrect, newTestingAttempt, readTestingAttempt, scoreTestingQuestions, testingStorageKey } from './csc179Exam'

afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

describe('CSC 179 final practice', () => {
  it('covers the study guide with distinct questions and usable answer keys in each format', () => {
    expect(testingTopics.map(t => t.id)).toEqual(['systems', 'vv', 'process', 'modeling', 'partitions', 'guessing', 'rules', 'inspection', 'paths', 'integration'])
    expect(new Set(examQuestions.map(q => q.id)).size).toBe(150)
    expect(new Set(examQuestions.map(q => q.prompt)).size).toBe(examQuestions.length)
    for (const topic of testingTopics) {
      expect(topic.questions.filter(q => q.kind === 'choice')).toHaveLength(8)
      expect(topic.questions.filter(q => q.kind === 'boolean')).toHaveLength(4)
      expect(topic.questions.filter(q => q.kind === 'blank')).toHaveLength(3)
      for (const q of topic.questions) {
        expect(q.explanation.trim()).not.toBe('')
        expect(q.accepted.length).toBeGreaterThan(0)
        expect(q.accepted.every(a => !!a.trim())).toBe(true)
        if (q.kind !== 'blank') {
          expect(new Set(q.choices).size).toBe(q.kind === 'boolean' ? 2 : 4)
          expect(q.choices.filter(option => isCorrect(q, option))).toHaveLength(1)
        }
      }
    }
    const answers = Object.fromEntries(examQuestions.map(q => [q.id, q.accepted[0]]))
    expect(scoreTestingQuestions(examQuestions, answers)).toEqual({ answered: 150, correct: 150, total: 150 })
  })

  it('counts partial attempts once per question; ignores case and spacing without accepting substrings', () => {
    const answers = { 'sys-open': 'It exchanges information across its boundary', 'sys-closed': 'False', 'int-stub-name': '  TeST   StUb  ', 'int-driver-name': 'driverless', 'part-name': '   ', unknown: 'not a question' }
    expect(scoreTestingQuestions(examQuestions, answers)).toEqual({ answered: 4, correct: 3, total: 150 })
    expect(scoreTestingQuestions(testingTopics[9].questions, answers)).toEqual({ answered: 2, correct: 1, total: 15 })
  })

  it('resumes a graded draft using known IDs, dropping invalid choices and unexpected fields', () => {
    localStorage.setItem(testingStorageKey, JSON.stringify({ topic: 'paths', graded: true, answers: { 'path-vg': '6', 'sys-open': 'invalid option', unknown: 'outside the bank', 'int-stub-name': 123, 'sys-static': ' ' } }))
    expect(readTestingAttempt()).toEqual({ topic: 'paths', graded: true, answers: { 'path-vg': '6' } })
    localStorage.setItem(testingStorageKey, JSON.stringify({ topic: 'retired', graded: true, answers: {} }))
    expect(readTestingAttempt()).toEqual(newTestingAttempt())
  })

  it('can start an attempt with corrupt or unavailable browser storage', () => {
    localStorage.setItem(testingStorageKey, '{')
    expect(readTestingAttempt()).toEqual(newTestingAttempt())
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Unavailable') })
    expect(readTestingAttempt()).toEqual(newTestingAttempt())
  })
})
