import { afterEach, describe, expect, it, vi } from 'vitest'
import { writtenLectures } from '../data/csc179Written'
import { gradeWrittenAnswer, localGraderAvailability } from './csc179Grader'
import { answerLimit, readFeedback } from './csc179Rubric'
import { readWrittenSession, writtenQuestions, writtenStorageKey } from './csc179WrittenSession'

const question = writtenQuestions[0]
const feedback = { checks: question.rubric.map(() => ({ mark: 'Partial', note: 'Give the distinction, not just the two terms.' })), nextStep: 'Explain an open and a closed system.' }
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('written exam practice', () => {
  it('maps the nine course-guide lectures in order and gives every prompt a rubric and a distinct sample answer', () => {
    expect(writtenLectures.map(l => l.questions.length)).toEqual([4, 4, 11, 3, 6, 3, 7, 4, 3])
    writtenLectures.forEach((l, i) => l.questions.forEach((q, j) => {
      expect(q.id).toBe(`${i + 1}.${j + 1}`)
      expect(q.rubric.length).toBeGreaterThan(1)
      expect(q.rubric.every(point => point.trim())).toBe(true)
      expect(q.sampleAnswer.trim()).not.toBe('')
    }))
    expect(new Set(writtenQuestions.map(q => q.prompt)).size).toBe(45)
    expect(new Set(writtenQuestions.map(q => q.sampleAnswer)).size).toBe(45)
  })

  it('keeps a usable draft if its stored assessment is invalid or its prompt has retired', () => {
    localStorage.setItem(writtenStorageKey, JSON.stringify({ current: 'retired', drafts: {
      '1.1': { text: 'My earlier response', feedback: { ...feedback, checks: [{ mark: 'Met', note: '' }] } },
      retired: { text: 'unknown' }, '1.2': { text: 34 },
    } }))
    expect(readWrittenSession()).toEqual({ current: '1.1', drafts: { '1.1': { text: 'My earlier response', feedback: undefined } } })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Storage blocked') })
    expect(readWrittenSession()).toEqual({ current: '1.1', drafts: {} })
  })

  it('creates a local session only for an explicit check, passes just this response, and frees it', async () => {
    const session = { prompt: vi.fn().mockResolvedValue(JSON.stringify(feedback)), destroy: vi.fn() }
    const model = { availability: vi.fn().mockResolvedValue('downloadable'), create: vi.fn().mockResolvedValue(session) }
    vi.stubGlobal('LanguageModel', model)
    expect(await localGraderAvailability()).toBe('downloadable')
    expect(model.create).not.toHaveBeenCalled()
    const { signal } = new AbortController()
    await expect(gradeWrittenAnswer(question, '  My response  ', signal, vi.fn())).resolves.toEqual(feedback)
    expect(JSON.parse(session.prompt.mock.calls[0][0])).toEqual({ question: question.prompt, rubric: question.rubric, studentAnswer: 'My response' })
    expect(model.create.mock.calls[0][0]).toMatchObject({ ...model.availability.mock.calls[0][0], signal })
    expect(session.destroy).toHaveBeenCalledOnce()
  })

  it('rejects empty or oversized submissions and incomplete model output without awarding a grade', async () => {
    const session = { prompt: vi.fn().mockResolvedValue('{"checks":[]}'), destroy: vi.fn() }
    const create = vi.fn().mockResolvedValue(session)
    vi.stubGlobal('LanguageModel', { create })
    const check = (text: string) => gradeWrittenAnswer(question, text, new AbortController().signal, vi.fn())
    await expect(check('  ')).rejects.toThrow()
    await expect(check('a'.repeat(answerLimit + 1))).rejects.toThrow()
    expect(create).not.toHaveBeenCalled()
    await expect(check('My response')).rejects.toThrow('Incomplete rubric feedback')
    expect(session.destroy).toHaveBeenCalledOnce()
    expect(readFeedback({ ...feedback, checks: question.rubric.map(() => ({ mark: 'Perfect', note: 'Fine' })) }, question)).toBeUndefined()
  })
})
