import type { ChapterQuizProgress, Csc138Progress } from '../types'
import { csc138ChapterList } from '../data/csc138Course'

export const STORAGE_KEY = 'csc138-progress-v1'

export const emptyProgress: Csc138Progress = {
  version: 1,
  completedLessons: [],
  completedActivities: [],
  quizAttempts: 0,
  bestQuizScore: 0,
  lastVisited: 'dashboard',
  chapterQuizzes: Object.fromEntries(csc138ChapterList.map(chapter => [chapter.id, {
    attempts: 0, bestScore: 0, total: chapter.quizQuestions.length,
  }])) as Csc138Progress['chapterQuizzes'],
}

function validNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
}

function loadQuiz(value: unknown, fallback: ChapterQuizProgress): ChapterQuizProgress {
  if (!value || typeof value !== 'object') return fallback
  const quiz = value as Partial<ChapterQuizProgress>
  return {
    attempts: validNumber(quiz.attempts, fallback.attempts),
    bestScore: validNumber(quiz.bestScore, fallback.bestScore),
    total: validNumber(quiz.total, fallback.total),
  }
}

export function loadProgress(storage: Pick<Storage, 'getItem'> = localStorage): Csc138Progress {
  try {
    const value = storage.getItem(STORAGE_KEY)
    if (!value) return emptyProgress
    const parsed = JSON.parse(value) as Partial<Csc138Progress>
    if (parsed.version !== 1) return emptyProgress
    const legacyChapter1 = {
      attempts: validNumber(parsed.quizAttempts, 0),
      bestScore: validNumber(parsed.bestQuizScore, 0),
      total: 10,
    }
    const chapterQuizzes = { ...emptyProgress.chapterQuizzes }
    for (const { id } of csc138ChapterList) {
      const saved = loadQuiz(parsed.chapterQuizzes?.[id], id === 'chapter1' ? legacyChapter1 : chapterQuizzes[id])
      if (saved.attempts > 0) chapterQuizzes[id] = saved
    }
    return {
      ...emptyProgress,
      ...parsed,
      quizAttempts: legacyChapter1.attempts,
      bestQuizScore: legacyChapter1.bestScore,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons.filter(id => typeof id === 'string') : [],
      completedActivities: Array.isArray(parsed.completedActivities) ? parsed.completedActivities.filter(id => typeof id === 'string') : [],
      chapterQuizzes,
    }
  } catch {
    return emptyProgress
  }
}

export function saveProgress(progress: Csc138Progress, storage: Pick<Storage, 'setItem'> = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(progress))
}

export function recordQuizAttempt(previous: ChapterQuizProgress, score: number, total: number): ChapterQuizProgress {
  const previousRate = previous.total > 0 ? previous.bestScore / previous.total : 0
  const nextRate = total > 0 ? score / total : 0
  return previous.attempts === 0 || nextRate > previousRate
    ? { attempts: previous.attempts + 1, bestScore: score, total }
    : { ...previous, attempts: previous.attempts + 1 }
}

export function calculateDelayMs(bits: number, rateMbps: number) {
  if (!Number.isFinite(bits) || !Number.isFinite(rateMbps) || bits <= 0 || rateMbps <= 0) return 0
  return (bits / (rateMbps * 1_000_000)) * 1_000
}
