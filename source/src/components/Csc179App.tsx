import { useEffect, useRef, useState } from 'react'
import { testingTopics, type TestingQuestion } from '../data/csc179Final'
import { examQuestions, isCorrect, newTestingAttempt, readTestingAttempt, scoreTestingQuestions, testingStorageKey } from '../lib/csc179Exam'
import './csc179.css'

const format = { choice: 'Multiple choice', boolean: 'True or false', blank: 'Fill in the blank' } as const
const count = (kind: TestingQuestion['kind']) => examQuestions.filter(q => q.kind === kind).length

function Question({ question: q, number, response, graded, change }: {
  question: TestingQuestion; number: number; response: string; graded: boolean; change: (value: string) => void
}) {
  const correct = graded && isCorrect(q, response)
  return <fieldset className="testing-question" disabled={graded}>
    <legend><small>{number} · {format[q.kind]}</small>{q.prompt}</legend>
    {q.kind === 'blank' ? <label className="testing-blank">Your answer<input type="text" autoComplete="off" spellCheck={false} value={response} onChange={event => change(event.target.value)}/></label> :
      <div className="testing-choices">{q.choices.map(option => <label key={option}>
        <input type="radio" name={q.id} value={option} checked={option === response} onChange={() => change(option)}/>{option}
      </label>)}</div>}
    {graded && <p className={`feedback ${correct ? 'correct' : 'incorrect'}`}><strong>{correct ? 'Correct.' : `${response.trim() ? 'Incorrect.' : 'Not answered.'} Answer: ${q.accepted[0]}.`}</strong> {q.explanation}</p>}
  </fieldset>
}

export default function Csc179App() {
  const [attempt, setAttempt] = useState(readTestingAttempt)
  const [canSave, setCanSave] = useState(true)
  const topicHeading = useRef<HTMLHeadingElement>(null)
  const scoreHeading = useRef<HTMLHeadingElement>(null)
  const topicIndex = testingTopics.findIndex(t => t.id === attempt.topic)
  const topic = testingTopics[topicIndex]
  const offset = testingTopics.slice(0, topicIndex).reduce((n, t) => n + t.questions.length, 0)
  const overall = scoreTestingQuestions(examQuestions, attempt.answers)
  useEffect(() => {
    try { localStorage.setItem(testingStorageKey, JSON.stringify(attempt)); setCanSave(true) }
    catch { setCanSave(false) }
  }, [attempt])

  const goToTopic = (id: string) => {
    setAttempt(prev => ({ ...prev, topic: id }))
    requestAnimationFrame(() => topicHeading.current?.focus())
  }
  const grade = () => {
    setAttempt(prev => ({ ...prev, graded: true }))
    requestAnimationFrame(() => scoreHeading.current?.focus())
  }
  const restart = () => {
    if (window.confirm('Clear your CSC 179 answers and start a new attempt?')) {
      setAttempt(newTestingAttempt())
      requestAnimationFrame(() => topicHeading.current?.focus())
    }
  }

  return <div className="app-shell testing-shell">
    <header className="notebook-header"><a className="notebook-name" href="#/">Spencer Le Bleu</a><nav aria-label="Course navigation"><a href="#/student">All study guides</a></nav></header>
    <main className="testing-exam">
      <header className="testing-intro"><p className="kicker">CSC 179 · Software Testing and Quality Assurance · Dr. Ahmed Salem</p><h1>Final practice exam</h1>
        <p>{examQuestions.length} questions in {testingTopics.length} topics: {count('choice')} multiple choice, {count('boolean')} true/false and {count('blank')} fill in the blank. Capitalization does not matter for written answers.</p>
        <details><summary>What to study</summary><p>These original questions follow the lecture topics in <cite>Study Guide Questions.docx</cite>. Each topic includes notes, a worked example and the course sources. Use the topic menu to work in any order.</p><ol>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t.id)}>{t.title}</button></li>)}</ol></details>
      </header>

      {attempt.graded && <section className="lab-panel testing-results" aria-labelledby="testing-score"><h2 ref={scoreHeading} tabIndex={-1} id="testing-score">Exam results</h2>
        <p role="status"><strong>{overall.correct} / {overall.total} correct ({Math.round(100 * overall.correct / overall.total)}%)</strong> · {overall.total - overall.answered} unanswered</p>
        <p>Select a topic to review its answers and explanations.</p>
        <ul>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t.id)}>{t.title}: {scoreTestingQuestions(t.questions, attempt.answers).correct}/{t.questions.length}</button></li>)}</ul>
        <div className="button-row"><button className="button button-small" onClick={() => { setAttempt(prev => ({ ...prev, graded: false })); requestAnimationFrame(() => topicHeading.current?.focus()) }}>Edit answers</button><button className="button button-small button-ghost" onClick={restart}>Start a new attempt</button></div>
      </section>}

      <nav className="testing-picker" aria-label="Exam navigation"><div className="testing-picker-field"><label htmlFor="testing-topic-select">Exam topic</label><select id="testing-topic-select" value={topic.id} onChange={event => goToTopic(event.target.value)}>{testingTopics.map((t, i) => <option value={t.id} key={t.id}>{i + 1}. {t.title}</option>)}</select></div>
        <div className="testing-progress"><strong>{overall.answered} of {overall.total} answered</strong><progress value={overall.answered} max={overall.total} aria-label="Questions answered"/></div>
      </nav>
      <p className="lab-note">{canSave ? 'This attempt is saved in this browser.' : 'Browser storage is unavailable. Keep this page open to retain your answers.'}</p>

      <section aria-labelledby="testing-topic-title" className="testing-topic" key={topic.id}>
        <header><span className="kicker">Topic {topicIndex + 1} of {testingTopics.length} · Questions {offset + 1}–{offset + topic.questions.length}</span><h2 id="testing-topic-title" ref={topicHeading} tabIndex={-1}>{topic.title}</h2>
          <details><summary>Study notes and example</summary><p>{topic.notes}</p><p><strong>Example.</strong> {topic.example}</p><p className="lab-note">{topic.source}</p></details>
        </header>
        {topic.questions.map((q, i) => <Question key={q.id} question={q} number={offset + i + 1} graded={attempt.graded} response={attempt.answers[q.id] ?? ''} change={value => setAttempt(prev => ({ ...prev, answers: { ...prev.answers, [q.id]: value } }))}/>)}
      </section>

      <footer className="testing-controls"><div className="button-row"><button className="button button-small button-ghost" disabled={topicIndex === 0} onClick={() => goToTopic(testingTopics[topicIndex - 1].id)}>Previous topic</button><button className="button button-small" disabled={topicIndex === testingTopics.length - 1} onClick={() => goToTopic(testingTopics[topicIndex + 1].id)}>Next topic</button></div>
        {!attempt.graded && <div><p>One point per correct answer. You can grade a partial attempt; unanswered questions count as incorrect.</p><button className="button" disabled={!overall.answered} onClick={grade}>Grade exam</button></div>}
        {attempt.graded && <button className="testing-link" onClick={() => scoreHeading.current?.focus()}>Back to results</button>}
      </footer>
    </main>
  </div>
}
