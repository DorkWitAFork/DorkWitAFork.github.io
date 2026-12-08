import { useId, useState } from 'react'
import type { QuizQuestion } from '../types'
import { MathText } from './MathText'

export function NetworkQuiz({ questions, label, title, instructions, recordScore }: {
  questions: QuizQuestion[]; label: string; title: string; instructions: string; recordScore?: (score: number) => void
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const titleId = useId()
  const score = questions.filter(question => answers[question.id] === question.answer).length
  return <section className="quiz-panel" aria-labelledby={titleId}>
    <div className="quiz-intro"><span>{label}</span><h2 id={titleId}>{title}</h2><p>{instructions}</p></div>
    {questions.map((question, index) => <fieldset className="question-card" key={question.id} disabled={submitted}>
      <legend><span>{String(index + 1).padStart(2, '0')}</span><MathText>{question.prompt}</MathText></legend>
      <div className="answer-list">{question.choices.map((choice, i) => {
        const state = !submitted ? '' : i === question.answer ? 'right' : answers[question.id] === i ? 'wrong' : ''
        return <label className={state} key={choice}><input type="radio" name={question.id} checked={answers[question.id] === i} onChange={() => setAnswers({ ...answers, [question.id]: i })}/><span className="answer-letter">{String.fromCharCode(65 + i)}</span><MathText>{choice}</MathText></label>
      })}</div>
      {submitted && <p className="answer-explanation"><strong>{answers[question.id] === question.answer ? 'Correct. ' : `Correct answer: ${String.fromCharCode(65 + question.answer)}. `}</strong><MathText>{question.explanation}</MathText></p>}
    </fieldset>)}
    {!submitted ? <button className="button" disabled={Object.keys(answers).length !== questions.length} onClick={() => { setSubmitted(true); recordScore?.(score) }}>Submit answers</button> : <div className="quiz-result"><div role="status"><span>Your score</span><strong>{score}<small>/{questions.length}</small></strong></div><p>Check the explanation below each question, then retry the ones you missed on paper.</p><button className="button button-ghost" onClick={() => { setAnswers({}); setSubmitted(false) }}>Try again</button></div>}
  </section>
}
