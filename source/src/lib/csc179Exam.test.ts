import { afterEach, describe, expect, it, vi } from 'vitest'
import { testingTopics } from '../data/csc179Final'
import { alternateQuestions } from '../data/csc179Formats'
import { examQuestions, fullExam, isCorrect, newTestingAttempt, questionVersion, readTestingSession, scoreTestingQuestions, testingStorageKey } from './csc179Exam'

afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

describe('CSC 179 final practice', () => {
  it('covers the study guide with distinct questions and usable answer keys in each format', () => {
    expect(testingTopics.map(t => t.id)).toEqual(['systems', 'vv', 'process', 'modeling', 'partitions', 'guessing', 'rules', 'inspection', 'paths', 'integration'])
    expect(new Set(examQuestions.map(q => q.id)).size).toBe(150)
    const versions = [...examQuestions, ...alternateQuestions]
    expect(versions).toHaveLength(450)
    expect(new Set(versions.map(q => q.prompt)).size).toBe(versions.length)
    for (const topic of testingTopics) {
      for (const base of topic.questions) for (const kind of ['choice', 'boolean', 'blank']) {
        const q = questionVersion(base, kind)
        expect([q.id, q.kind]).toEqual([base.id, kind])
        expect(q.explanation.trim()).not.toBe('')
        expect(q.accepted.length).toBeGreaterThan(0)
        expect(q.accepted.every(a => !!a.trim())).toBe(true)
        if (q.kind === 'blank') expect(q.prompt).toContain('____')
        else {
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

  it('resumes a pre-section full exam with its topic, answers, grade and original question order', () => {
    localStorage.setItem(testingStorageKey, JSON.stringify({ topic: 'paths', graded: true, answers: { 'path-vg': '6', 'sys-open': 'invalid option', unknown: 'outside the bank', 'int-stub-name': 123, 'sys-static': ' ' } }))
    expect(readTestingSession()).toEqual({ scope: 'full', examTopic: 'paths', attempts: { full: { order: examQuestions.map(q => q.id), formats: {}, choiceOrder: {}, graded: true, answers: { 'path-vg': '6' } } } })
  })

  it('shuffles the full bank and a section on new attempts without duplicating or changing questions', () => {
    const random = vi.spyOn(Math, 'random')
    for (const { id, questions } of [{ id: fullExam, questions: examQuestions }, ...testingTopics]) {
      const original = questions.map(q => q.id)
      random.mockReturnValue(0)
      const first = newTestingAttempt(id)
      expect(newTestingAttempt(id, first).formats).not.toEqual(first.formats)
      random.mockReturnValue(0.5)
      const second = newTestingAttempt(id, first)
      expect(first.order).not.toEqual(second.order)
      for (const draft of [first, second]) {
        expect([...draft.order].sort()).toEqual([...original].sort())
        for (const topic of testingTopics.filter(t => id === fullExam || t.id === id)) {
          const kinds = topic.questions.map(q => draft.formats[q.id])
          expect(kinds.filter(k => k === 'choice')).toHaveLength(8)
          expect(kinds.filter(k => k === 'boolean')).toHaveLength(4)
          expect(kinds.filter(k => k === 'blank')).toHaveLength(3)
        }
      }
      expect(questions.map(q => q.id)).toEqual(original)
    }
  })

  it('gives each multiple-choice question a complete option order for the attempt', () => {
    const attempt = newTestingAttempt()
    for (const base of examQuestions) {
      const q = questionVersion(base, attempt.formats[base.id])
      if (q.kind === 'choice') {
        const displayed = attempt.choiceOrder[q.id].map(i => q.choices[i])
        expect([...displayed].sort()).toEqual([...q.choices].sort())
        expect(displayed.filter(option => isCorrect(q, option))).toEqual(q.accepted)
      } else expect(attempt.choiceOrder[q.id]).toBeUndefined()
    }
  })

  it('resumes and grades the assigned formats even when a concept has different answers in a section and the full exam', () => {
    const full = newTestingAttempt()
    const systems = newTestingAttempt('systems')
    for (const [draft, questions] of [[full, examQuestions], [systems, testingTopics[0].questions]] as const) {
      draft.answers = Object.fromEntries(questions.map(q => [q.id, questionVersion(q, draft.formats[q.id]).accepted[0]]))
      draft.graded = true
    }
    localStorage.setItem(testingStorageKey, JSON.stringify({ scope: 'systems', attempts: { full, systems } }))
    const { attempts } = readTestingSession()
    expect(attempts).toEqual({ full, systems })
    const restored = examQuestions.map(q => questionVersion(q, attempts.full.formats[q.id]))
    expect(scoreTestingQuestions(restored, attempts.full.answers)).toEqual({ answered: 150, correct: 150, total: 150 })
  })

  it('restores only the selected section’s questions and repairs a partial or stale order', () => {
    localStorage.setItem(testingStorageKey, JSON.stringify({ scope: 'integration', examTopic: 'systems', attempts: {
      full: { answers: { 'sys-static': 'static' } },
      integration: { order: ['int-stub-name', 'sys-static', 'int-stub-name', 'retired'], choiceOrder: { 'int-unit': [3, 3, 12, null, '2', 1], 'int-stub': [1, 0], 'sys-open': [1, 2, 3, 0] }, answers: { 'int-stub-name': 'stub', 'sys-static': 'static' }, graded: true },
    } }))
    const session = readTestingSession()
    expect(session.scope).toBe('integration')
    expect(session.attempts.full.answers).toEqual({ 'sys-static': 'static' })
    const section = session.attempts.integration
    expect(section.choiceOrder).toEqual({ 'int-unit': [3, 1, 0, 2] })
    expect(section.answers).toEqual({ 'int-stub-name': 'stub' })
    expect(section.graded).toBe(true)
    expect(section.order[0]).toBe('int-stub-name')
    expect([...section.order].sort()).toEqual(testingTopics[9].questions.map(q => q.id).sort())
  })

  it('can start an attempt with corrupt or unavailable browser storage', () => {
    const empty = { scope: 'full', examTopic: 'systems', attempts: { full: { answers: {}, graded: false } } }
    localStorage.setItem(testingStorageKey, JSON.stringify({ scope: 'retired', examTopic: 'retired', attempts: { full: { answers: {}, graded: true } } }))
    expect(readTestingSession()).toMatchObject(empty)
    localStorage.setItem(testingStorageKey, '{')
    expect(readTestingSession()).toMatchObject(empty)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Unavailable') })
    expect(readTestingSession()).toMatchObject(empty)
  })
})
