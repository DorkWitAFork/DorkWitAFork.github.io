import { useEffect, useRef, useState } from 'react'
import { testingTopics, type TestingQuestion, type TestingTopic } from '../data/csc179Final'
import { examQuestions, fullExam, isCorrect, newTestingAttempt, readTestingSession, scoreTestingQuestions, testingStorageKey, type TestingAttempt } from '../lib/csc179Exam'
import './csc179.css'

const format = { choice: 'Multiple choice', boolean: 'True or false', blank: 'Fill in the blank' } as const

function Question({ question: q, number, choiceOrder, response, graded, change }: {
  question: TestingQuestion; number: number; choiceOrder?: number[]; response: string; graded: boolean; change: (value: string) => void
}) {
  const correct = graded && isCorrect(q, response)
  return <fieldset className="testing-question" disabled={graded}>
    <legend><small>{number} · {format[q.kind]}</small>{q.prompt}</legend>
    {q.kind === 'blank' ? <label className="testing-blank">Your answer<input type="text" autoComplete="off" spellCheck={false} value={response} onChange={event => change(event.target.value)}/></label> :
      <div className="testing-choices">{(choiceOrder?.map(i => q.choices[i]) ?? q.choices).map(option => <label key={option}>
        <input type="radio" name={q.id} value={option} checked={option === response} onChange={() => change(option)}/>{option}
      </label>)}</div>}
    {graded && <p className={`feedback ${correct ? 'correct' : 'incorrect'}`}><strong>{correct ? 'Correct.' : `${response.trim() ? 'Incorrect.' : 'Not answered.'} Answer: ${q.accepted[0]}.`}</strong> {q.explanation}</p>}
  </fieldset>
}

export default function Csc179App() {
  const [session, setSession] = useState(readTestingSession)
  const [canSave, setCanSave] = useState(true)
  const topicHeading = useRef<HTMLHeadingElement>(null)
  const scoreHeading = useRef<HTMLHeadingElement>(null)
  const { scope } = session
  const isFull = scope === fullExam
  const attempt = session.attempts[scope]
  const topicIndex = testingTopics.findIndex(t => t.id === (isFull ? session.examTopic : scope))
  const topic = testingTopics[topicIndex]
  const bank = isFull ? examQuestions : topic.questions
  const count = (kind: TestingQuestion['kind']) => bank.filter(q => q.kind === kind).length
  const score = scoreTestingQuestions(bank, attempt.answers)
  const offset = isFull ? testingTopics.slice(0, topicIndex).reduce((n, t) => n + t.questions.length, 0) : 0
  const questionsById = new Map(topic.questions.map(q => [q.id, q]))
  const visibleQuestions = attempt.order.flatMap(id => questionsById.get(id) ?? [])
  useEffect(() => {
    try { localStorage.setItem(testingStorageKey, JSON.stringify(session)); setCanSave(true) }
    catch { setCanSave(false) }
  }, [session])

  const updateAttempt = (edit: (current: TestingAttempt) => TestingAttempt) => {
    setSession(prev => ({ ...prev, attempts: { ...prev.attempts, [scope]: edit(prev.attempts[scope]) } }))
  }
  const chooseScope = (section?: TestingTopic) => {
    const next = section?.id ?? fullExam
    if (next === scope) return
    const draft = session.attempts[next] ?? newTestingAttempt(section?.questions ?? examQuestions)
    setSession(prev => ({ ...prev, scope: next, attempts: { ...prev.attempts, [next]: draft } }))
  }
  const goToTopic = (next: TestingTopic) => {
    if (isFull) setSession(prev => ({ ...prev, examTopic: next.id }))
    else chooseScope(next)
    requestAnimationFrame(() => {
      const heading = isFull ? topicHeading.current : scoreHeading.current ?? topicHeading.current
      heading?.focus()
    })
  }
  const grade = () => {
    updateAttempt(prev => ({ ...prev, graded: true }))
    requestAnimationFrame(() => scoreHeading.current?.focus())
  }
  const restart = () => {
    if (!window.confirm(`Clear the answers for ${isFull ? 'the full exam' : topic.title} and reshuffle the questions and multiple-choice options?`)) return
    const fresh = newTestingAttempt(bank)
    setSession(prev => ({ ...prev, examTopic: isFull ? testingTopics[0].id : prev.examTopic, attempts: { ...prev.attempts, [scope]: fresh } }))
    requestAnimationFrame(() => topicHeading.current?.focus())
  }

  return <div className="app-shell testing-shell">
    <header className="notebook-header"><a className="notebook-name" href="#/">Spencer Le Bleu</a><nav aria-label="Course navigation"><a href="#/student">All study guides</a></nav></header>
    <main className="testing-exam">
      <header className="testing-intro"><p className="kicker">CSC 179 · Software Testing and Quality Assurance · Dr. Ahmed Salem</p><h1>Final practice exam</h1>
        <p>Take the full exam or get a score for one section. Each new attempt shuffles question order and multiple-choice options.</p>
        <details><summary>What to study</summary><p>These original questions follow the lecture topics in <cite>Study Guide Questions.docx</cite>. Each topic includes notes, a worked example and the course sources.</p><ol>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t)}>{t.title}</button></li>)}</ol></details>
      </header>

      <nav className="testing-picker" aria-label="Exam navigation">
        <div className="testing-mode button-row" role="group" aria-label="Practice mode">
          <button className={`button button-small${isFull ? '' : ' button-ghost'}`} aria-pressed={isFull} onClick={() => chooseScope()}>Full exam · {examQuestions.length} questions</button>
          <button className={`button button-small${isFull ? ' button-ghost' : ''}`} aria-pressed={!isFull} onClick={() => chooseScope(topic)}>Single section · {topic.questions.length} questions</button>
        </div>
        <div className="testing-picker-field"><label htmlFor="testing-topic-select">{isFull ? 'Exam topic' : 'Practice section'}</label><select id="testing-topic-select" value={topic.id} onChange={event => goToTopic(testingTopics[event.target.selectedIndex])}>{testingTopics.map((t, i) => <option value={t.id} key={t.id}>{i + 1}. {t.title}</option>)}</select></div>
        <div className="testing-progress"><strong>{score.answered} of {score.total} answered</strong><progress value={score.answered} max={score.total} aria-label="Questions answered"/></div>
      </nav>
      <p className="lab-note">{count('choice')} multiple choice, {count('boolean')} true/false and {count('blank')} fill in the blank. Capitalization does not matter for written answers.<br/>{canSave ? 'This browser saves the full exam and each section separately.' : 'Browser storage is unavailable. Keep this page open to retain your answers.'}</p>

      {attempt.graded && <section className="lab-panel testing-results" aria-labelledby="testing-score"><h2 ref={scoreHeading} tabIndex={-1} id="testing-score">{isFull ? 'Exam results' : 'Section results'}</h2>
        <p role="status"><strong>{score.correct} / {score.total} correct ({Math.round(100 * score.correct / score.total)}%)</strong> · {score.total - score.answered} unanswered</p>
        {isFull ? <><p>Select a topic to review its answers and explanations.</p>
          <ul>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t)}>{t.title}: {scoreTestingQuestions(t.questions, attempt.answers).correct}/{t.questions.length}</button></li>)}</ul></> : <p>Review the answers for {topic.title} below.</p>}
        <div className="button-row"><button className="button button-small" onClick={() => { updateAttempt(prev => ({ ...prev, graded: false })); requestAnimationFrame(() => topicHeading.current?.focus()) }}>Edit answers</button><button className="button button-small button-ghost" onClick={restart}>{isFull ? 'Start a new attempt' : 'Retry this section'}</button></div>
      </section>}

      <section aria-labelledby="testing-topic-title" className="testing-topic" key={topic.id}>
        <header><span className="kicker">{isFull ? `Topic ${topicIndex + 1} of ${testingTopics.length}` : 'Section practice'} · Questions {offset + 1}–{offset + topic.questions.length}</span><h2 id="testing-topic-title" ref={topicHeading} tabIndex={-1}>{topic.title}</h2>
          <details><summary>Study notes and example</summary><p>{topic.notes}</p><p><strong>Example.</strong> {topic.example}</p><p className="lab-note">{topic.source}</p></details>
        </header>
        {visibleQuestions.map((q, i) => <Question key={q.id} question={q} number={offset + i + 1} choiceOrder={attempt.choiceOrder[q.id]} graded={attempt.graded} response={attempt.answers[q.id] ?? ''} change={value => updateAttempt(prev => ({ ...prev, answers: { ...prev.answers, [q.id]: value } }))}/>)}
      </section>

      <footer className="testing-controls">{isFull && <div className="button-row"><button className="button button-small button-ghost" disabled={topicIndex === 0} onClick={() => goToTopic(testingTopics[topicIndex - 1])}>Previous topic</button><button className="button button-small" disabled={topicIndex === testingTopics.length - 1} onClick={() => goToTopic(testingTopics[topicIndex + 1])}>Next topic</button></div>}
        {!attempt.graded && <div><p>One point per correct answer. You can grade a partial attempt; unanswered questions count as incorrect.</p><button className="button" disabled={!score.answered} onClick={grade}>{isFull ? 'Grade exam' : 'Grade section'}</button></div>}
        {attempt.graded && <button className="testing-link" onClick={() => scoreHeading.current?.focus()}>Back to results</button>}
      </footer>
    </main>
  </div>
}
