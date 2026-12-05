export type View = 'dashboard' | 'roadmap' | 'chapter1' | 'practice' | 'reference'

export const csc138ChapterIds = ['chapter1', 'chapter2', 'chapter3', 'chapter4', 'chapter5', 'chapter6', 'chapter7'] as const
export type Csc138ChapterId = typeof csc138ChapterIds[number]
export type Csc138View = View | Csc138ChapterId | 'midterm' | 'final'
export type Csc139ChapterId = 'chapter1' | 'chapter2'
export type Csc139View = View | 'chapter2'

export type Lesson = {
  id: string
  number: string
  title: string
  eyebrow: string
  minutes: number
  summary: string
  objectives: string[]
  sections: Array<{
    title: string
    body: string
    points?: string[]
    code?: {
      label: string
      language: string
      content: string
    }
  }>
  keyTerms: string[]
  source: string
}

export type QuizQuestion = {
  id: string
  prompt: string
  choices: string[]
  answer: number
  explanation: string
}

export type Progress = {
  version: 1
  completedLessons: string[]
  completedActivities: string[]
  quizAttempts: number
  bestQuizScore: number
  lastVisited: string
}

export type ChapterQuizProgress = {
  attempts: number
  bestScore: number
  total: number
}

export type Csc138Progress = Progress & {
  chapterQuizzes: Record<Csc138ChapterId, ChapterQuizProgress>
}

export type Csc139Progress = Progress & {
  chapterQuizzes: Record<Csc139ChapterId, ChapterQuizProgress>
}
