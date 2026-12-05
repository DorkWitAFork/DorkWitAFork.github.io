import { describe, expect, it } from 'vitest'
import { calculateDelayMs, emptyProgress, loadProgress, recordQuizAttempt, saveProgress, STORAGE_KEY } from './progress'

function memoryStorage(initial?: string) {
  const values = new Map<string, string>()
  if (initial) values.set(STORAGE_KEY, initial)
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
}

describe('calculateDelayMs', () => {
  it('converts bits and megabits per second to milliseconds', () => {
    expect(calculateDelayMs(10_000, 100)).toBeCloseTo(0.1)
    expect(calculateDelayMs(12_000, 6)).toBeCloseTo(2)
  })

  it('rejects non-positive inputs', () => {
    expect(calculateDelayMs(0, 100)).toBe(0)
    expect(calculateDelayMs(1000, -1)).toBe(0)
  })
})

describe('recordQuizAttempt', () => {
  it('keeps a stronger historical result with its original denominator', () => {
    expect(recordQuizAttempt({ attempts: 1, bestScore: 10, total: 10 }, 9, 18)).toEqual({ attempts: 2, bestScore: 10, total: 10 })
  })

  it('replaces a historical result when the new percentage is higher', () => {
    expect(recordQuizAttempt({ attempts: 1, bestScore: 6, total: 10 }, 14, 18)).toEqual({ attempts: 2, bestScore: 14, total: 18 })
  })
})

describe('progress storage', () => {
  it('keeps the original storage key', () => {
    expect(STORAGE_KEY).toBe('csc138-progress-v1')
  })

  it('returns empty progress for missing or malformed data', () => {
    expect(loadProgress(memoryStorage())).toEqual(emptyProgress)
    expect(loadProgress(memoryStorage('{broken'))).toEqual(emptyProgress)
  })

  it('round-trips valid progress', () => {
    const storage = memoryStorage()
    const progress = {
      ...emptyProgress,
      completedLessons: ['protocols', 'ch2-http-connections'],
      completedActivities: ['delay', 'ch2-cache-calculator'],
      chapterQuizzes: {
        ...emptyProgress.chapterQuizzes,
        chapter1: { attempts: 1, bestScore: 8, total: 10 },
        chapter2: { attempts: 2, bestScore: 9, total: 10 },
        chapter3: { attempts: 1, bestScore: 15, total: 24 },
        chapter4: { attempts: 1, bestScore: 24, total: 30 },
        chapter5: { attempts: 1, bestScore: 8, total: 18 },
      },
    }
    saveProgress(progress, storage)
    expect(loadProgress(storage)).toEqual(progress)
  })

  it('migrates legacy quiz fields into Chapter 1', () => {
    const oldProgress = JSON.stringify({
      version: 1,
      completedLessons: ['protocols'],
      completedActivities: ['delay'],
      quizAttempts: 3,
      bestQuizScore: 8,
      lastVisited: 'practice',
    })
    const loaded = loadProgress(memoryStorage(oldProgress))
    expect(loaded.chapterQuizzes.chapter1).toEqual({ attempts: 3, bestScore: 8, total: 10 })
    expect(loaded.chapterQuizzes.chapter2).toEqual({ attempts: 0, bestScore: 0, total: 26 })
    expect(loaded.chapterQuizzes.chapter3).toEqual({ attempts: 0, bestScore: 0, total: 36 })
    expect(loaded.chapterQuizzes.chapter4).toEqual({ attempts: 0, bestScore: 0, total: 42 })
    expect(loaded.completedLessons).toEqual(['protocols'])
  })

  it('sanitizes invalid IDs and nested quiz values', () => {
    const stored = JSON.stringify({
      version: 1,
      completedLessons: ['protocols', 12, null],
      completedActivities: ['delay', false],
      quizAttempts: 1,
      bestQuizScore: 4,
      chapterQuizzes: {
        chapter1: { attempts: -1, bestScore: 'high', total: 10 },
        chapter2: { attempts: 2, bestScore: 7, total: 10 },
      },
    })
    const loaded = loadProgress(memoryStorage(stored))
    expect(loaded.completedLessons).toEqual(['protocols'])
    expect(loaded.completedActivities).toEqual(['delay'])
    expect(loaded.chapterQuizzes.chapter1).toEqual({ attempts: 1, bestScore: 4, total: 10 })
    expect(loaded.chapterQuizzes.chapter2).toEqual({ attempts: 2, bestScore: 7, total: 10 })
    expect(loaded.chapterQuizzes.chapter3).toEqual({ attempts: 0, bestScore: 0, total: 36 })
    expect(loaded.chapterQuizzes.chapter4).toEqual({ attempts: 0, bestScore: 0, total: 42 })
  })

  it('backfills Chapter 3 without changing an older two-chapter save', () => {
    const stored = JSON.stringify({
      ...emptyProgress,
      completedLessons: ['ch2-http-connections'],
      completedActivities: ['ch2-cache-calculator'],
      chapterQuizzes: {
        chapter1: { attempts: 1, bestScore: 7, total: 10 },
        chapter2: { attempts: 2, bestScore: 20, total: 26 },
      },
    })
    const loaded = loadProgress(memoryStorage(stored))
    expect(loaded.completedLessons).toEqual(['ch2-http-connections'])
    expect(loaded.completedActivities).toEqual(['ch2-cache-calculator'])
    expect(loaded.chapterQuizzes.chapter2).toEqual({ attempts: 2, bestScore: 20, total: 26 })
    expect(loaded.chapterQuizzes.chapter3).toEqual({ attempts: 0, bestScore: 0, total: 36 })
    expect(loaded.chapterQuizzes.chapter4).toEqual({ attempts: 0, bestScore: 0, total: 42 })
  })

  it('backfills Chapter 4 without losing Chapter 3 quiz and lesson progress', () => {
    const stored = JSON.stringify({ ...emptyProgress, completedLessons: ['ch3-tcp-ack'], completedActivities: ['ch3-udp-length'], chapterQuizzes: { chapter1: emptyProgress.chapterQuizzes.chapter1, chapter2: emptyProgress.chapterQuizzes.chapter2, chapter3: { attempts: 2, bestScore: 20, total: 36 } } })
    const loaded = loadProgress(memoryStorage(stored))
    expect(loaded.completedLessons).toEqual(['ch3-tcp-ack'])
    expect(loaded.chapterQuizzes.chapter3).toEqual({ attempts: 2, bestScore: 20, total: 36 })
    expect(loaded.chapterQuizzes.chapter4).toEqual({ attempts: 0, bestScore: 0, total: 42 })
  })

  it('backfills Chapter 5 and preserves historical Chapter 4 scores and activity IDs', () => {
    const stored = JSON.stringify({ version: 1, completedLessons: ['ch4-cidr'], completedActivities: ['ch4-longest-prefix'], chapterQuizzes: { chapter4: { attempts: 2, bestScore: 25, total: 30 } } })
    const loaded = loadProgress(memoryStorage(stored))
    expect(loaded.chapterQuizzes.chapter5).toEqual({ attempts: 0, bestScore: 0, total: 30 })
    expect(loaded.chapterQuizzes.chapter4).toEqual({ attempts: 2, bestScore: 25, total: 30 })
    expect(loaded.completedLessons).toEqual(['ch4-cidr'])
    expect(loaded.completedActivities).toEqual(['ch4-longest-prefix'])
  })

  it('ignores data from an unknown schema version', () => {
    expect(loadProgress(memoryStorage(JSON.stringify({ version: 2, completedLessons: ['old'] })))).toEqual(emptyProgress)
  })

  it('keeps a completed 18-question Chapter 5 result and backfills Chapters 6 and 7', () => {
    const old = { attempts: 2, bestScore: 15, total: 18 }
    const saved = { version: 1, completedActivities: ['ch5-dijkstra-trace'], chapterQuizzes: { chapter5: old } }
    const loaded = loadProgress(memoryStorage(JSON.stringify(saved)))
    expect(loaded.completedActivities).toEqual(['ch5-dijkstra-trace'])
    expect(loaded.chapterQuizzes.chapter5).toEqual(old)
    expect(recordQuizAttempt(old, 20, 30)).toEqual({ ...old, attempts: 3 })
    expect(recordQuizAttempt(old, 26, 30)).toEqual({ attempts: 3, bestScore: 26, total: 30 })
    expect(loaded.chapterQuizzes.chapter6).toEqual({ attempts: 0, bestScore: 0, total: 22 })
    expect(loaded.chapterQuizzes.chapter7).toEqual({ attempts: 0, bestScore: 0, total: 22 })
  })
})
