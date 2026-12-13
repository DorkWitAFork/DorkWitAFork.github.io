import { useEffect, useRef, useState } from 'react'
import { testingTopics, type TestingQuestion, type TestingTopic } from '../data/csc179Final'
import { examQuestions, fullExam, isCorrect, newTestingAttempt, readTestingSession, scoreTestingQuestions, testingStorageKey, type TestingAttempt } from '../lib/csc179Exam'
import { Icon } from './Icons'
import { lazyCourseView } from './lazyCourseView'
import './csc179.css'

const format = { choice: 'Multiple choice', boolean: 'True or false', blank: 'Fill in the blank' } as const
const verdict = { correct: 'Correct.', incorrect: 'Incorrect.', unanswered: 'Not answered.' }
const WrittenPractice = lazyCourseView(() => import('./Csc179WrittenPractice'))

function orderedQuestions(topic: TestingTopic, attempt: TestingAttempt) {
  const byId = new Map(topic.questions.map(q => [q.id, q]))
  return attempt.order.flatMap(id => byId.get(id) ?? [])
}

function orderedChoices(q: TestingQuestion, order?: number[]) {
  if (q.kind === 'blank') return []
  return order?.map(i => q.choices[i]) ?? q.choices
}

function FlashCard({ question: q, choiceOrder }: { question: TestingQuestion; choiceOrder?: number[] }) {
  const [flipped, setFlipped] = useState(false)
  const choices = orderedChoices(q, choiceOrder)
  return <button type="button" className="testing-card" onClick={() => setFlipped(!flipped)}
    aria-label={flipped ? 'Show question' : 'Show answer'} aria-describedby={flipped ? 'card-answer' : 'card-question'}>
    <span className="testing-card-inner" data-flipped={flipped}>
      <span className="testing-card-face" aria-hidden={flipped}>
        <span id="card-question">
          <span className="kicker">{format[q.kind]}</span>
          <strong>{q.prompt}</strong>
          {choices.map((choice, i) => <span className="testing-card-option" key={choice}><b>{String.fromCharCode(65 + i)}.</b> {choice}</span>)}
        </span>
        <span className="testing-card-hint"><Icon name="reset" size={16}/>Show answer</span>
      </span>
      <span className="testing-card-face testing-card-back" aria-hidden={!flipped}>
        <span id="card-answer">
          <span className="kicker">Correct answer</span>
          <strong>{q.accepted[0]}</strong>
          {q.explanation}
        </span>
        <span className="testing-card-hint"><Icon name="reset" size={16}/>Show question</span>
      </span>
    </span>
  </button>
}

function AnswerFeedback({ question, response }: { question: TestingQuestion; response: string }) {
  const answer = response.trim()
  const key = question.accepted[0]
  const result = !answer ? 'unanswered' : isCorrect(question, answer) ? 'correct' : 'incorrect'
  return <div className={`feedback ${result}`}>
    <strong>{verdict[result]}</strong>
    {answer && answer !== key && <p><b>Your answer:</b> {answer}</p>}
    <p><b>Correct answer:</b> {key}</p>
    <p><b>Explanation:</b> {question.explanation}</p>
  </div>
}

function Question({ question: q, number, choiceOrder, response, graded, change }: {
  question: TestingQuestion; number: number; choiceOrder?: number[]; response: string; graded: boolean; change: (value: string) => void
}) {
  return <fieldset className="testing-question" disabled={graded}>
    <legend><small>{number} · {format[q.kind]}</small>{q.prompt}</legend>
    {q.kind === 'blank' ? <label className="testing-blank">Your answer<input type="text" autoComplete="off" spellCheck={false} value={response} onChange={event => change(event.target.value)}/></label> :
      <div className="testing-choices">{orderedChoices(q, choiceOrder).map(option => <label key={option}>
        <input type="radio" name={q.id} value={option} checked={option === response} onChange={() => change(option)}/>{option}
      </label>)}</div>}
    {graded && <AnswerFeedback question={q} response={response}/>}
  </fieldset>
}

function ObjectivePractice() {
  const [session, setSession] = useState(readTestingSession)
  const [cardIndex, setCardIndex] = useState<number | null>(null)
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
  const reviewAllTopics = isFull && attempt.graded && cardIndex === null
  // Keep the deck in the same topic and question order as the exam, with its own position.
  const deck = cardIndex === null ? [] : (isFull ? testingTopics : [topic]).flatMap(t =>
    orderedQuestions(t, attempt).map(question => ({ topic: t, question })))
  const card = cardIndex === null ? null : { ...deck[cardIndex], index: cardIndex }
  const activeTopic = card?.topic ?? topic
  const firstQuestion = (t: TestingTopic) => bank.indexOf(t.questions[0])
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
    if (card) setCardIndex(0)
    const draft = session.attempts[next] ?? newTestingAttempt(section?.questions ?? examQuestions)
    setSession(prev => ({ ...prev, scope: next, attempts: { ...prev.attempts, [next]: draft } }))
  }
  const goToTopic = (next: TestingTopic) => {
    if (card) {
      if (isFull) setCardIndex(firstQuestion(next))
      else chooseScope(next)
      return
    }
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

  return <>
      <header className="testing-intro"><p className="kicker">CSC 179 · Software Testing and Quality Assurance · Dr. Ahmed Salem</p><h1>Final practice exam</h1>
        <p>Take the full exam, get a score for one section, or write a response to a lecture question. Each new scored attempt shuffles question order and multiple-choice options.</p>
        <details><summary>What to study</summary><p>These original questions follow the lecture topics in <cite>Study Guide Questions.docx</cite>. Each topic includes notes, a worked example and the course sources.</p><ol>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t)}>{t.title}</button></li>)}</ol></details>
      </header>

      <nav className="testing-picker" aria-label="Exam navigation">
        <div className="testing-mode button-row" role="group" aria-label="Practice mode">
          <button className={`button button-small${isFull ? '' : ' button-ghost'}`} aria-pressed={isFull} onClick={() => chooseScope()}>Full exam · {examQuestions.length} questions</button>
          <button className={`button button-small${isFull ? ' button-ghost' : ''}`} aria-pressed={!isFull} onClick={() => chooseScope(activeTopic)}>Single section · {activeTopic.questions.length} questions</button>
          <a className="button button-small button-ghost" href="#/student/csc179/written">Written practice</a>
          <label className="button button-small button-ghost testing-card-toggle">
            <input type="checkbox" checked={!!card} onChange={e => setCardIndex(e.target.checked ? firstQuestion(topic) : null)}/>
            Flash card version
          </label>
        </div>
        {!reviewAllTopics && <div className="testing-picker-field"><label htmlFor="testing-topic-select">{isFull ? 'Exam topic' : 'Practice section'}</label><select id="testing-topic-select" value={activeTopic.id} onChange={event => goToTopic(testingTopics[event.target.selectedIndex])}>{testingTopics.map((t, i) => <option value={t.id} key={t.id}>{i + 1}. {t.title}</option>)}</select></div>}
        <div className="testing-progress">
          <strong role="status">{card ? `Card ${card.index + 1} of ${bank.length}` : `${score.answered} of ${score.total} answered`}</strong>
          <progress value={card ? card.index + 1 : score.answered} max={bank.length} aria-label={card ? 'Card position' : 'Questions answered'}/>
        </div>
      </nav>
      {card ? <section className="testing-deck" aria-label="Flash cards">
        <p className="lab-note">Select the card to flip it. Flash cards don’t affect your score.</p>
        <FlashCard key={`${scope}-${card.question.id}`} question={card.question} choiceOrder={attempt.choiceOrder[card.question.id]}/>
        <div className="button-row">
          <button className="button button-small button-ghost" disabled={card.index === 0} onClick={() => setCardIndex(card.index - 1)}>Previous card</button>
          <button className="testing-link" onClick={() => setCardIndex(null)}>Exit flash cards</button>
          <button className="button button-small" disabled={card.index === deck.length - 1} onClick={() => setCardIndex(card.index + 1)}>Next card</button>
        </div>
      </section> : <>
      <p className="lab-note">{count('choice')} multiple choice, {count('boolean')} true/false and {count('blank')} fill in the blank. Capitalization does not matter for written answers.<br/>{canSave ? 'This browser saves the full exam and each section separately.' : 'Browser storage is unavailable. Keep this page open to retain your answers.'}</p>

      {attempt.graded && <section className="lab-panel testing-results" aria-labelledby="testing-score"><h2 ref={scoreHeading} tabIndex={-1} id="testing-score">{isFull ? 'Exam results' : 'Section results'}</h2>
        <p role="status"><strong>{score.correct} / {score.total} correct ({Math.round(100 * score.correct / score.total)}%)</strong> · {score.total - score.answered} unanswered</p>
        {isFull ? <><p>Scroll through all {score.total} questions below, or jump to a topic to review its answers.</p>
          <ul>{testingTopics.map(t => <li key={t.id}><button type="button" className="testing-link" onClick={() => goToTopic(t)}>{t.title}: {scoreTestingQuestions(t.questions, attempt.answers).correct}/{t.questions.length}</button></li>)}</ul></> : <p>Review the answers for {topic.title} below.</p>}
        <div className="button-row"><button className="button button-small" onClick={() => { updateAttempt(prev => ({ ...prev, graded: false })); requestAnimationFrame(() => topicHeading.current?.focus()) }}>Edit answers</button><button className="button button-small button-ghost" onClick={restart}>{isFull ? 'Start a new attempt' : 'Retry this section'}</button></div>
      </section>}

      {testingTopics.map((t, index) => {
        if (!reviewAllTopics && index !== topicIndex) return null
        const offset = firstQuestion(t)
        const questions = orderedQuestions(t, attempt)
        const headingId = `testing-topic-${t.id}`
        const readings = <aside className="testing-readings" aria-labelledby={`${headingId}-readings`}>
          <h3 id={`${headingId}-readings`}>Course files to review</h3>
          <ul>{t.readings.map(([file, focus]) => <li key={file}><strong>{file}</strong><br/>{focus}</li>)}</ul>
        </aside>
        return <section aria-labelledby={headingId} className="testing-topic" key={t.id}>
          <header><span className="kicker">{isFull ? `Topic ${index + 1} of ${testingTopics.length}` : 'Section practice'} · Questions {offset + 1}–{offset + questions.length}</span><h2 id={headingId} ref={index === topicIndex ? topicHeading : undefined} tabIndex={-1}>{t.title}</h2>
            {!isFull && readings}
            <details><summary>Study notes and example</summary><p>{t.notes}</p><p><strong>Example.</strong> {t.example}</p>{isFull && readings}</details>
          </header>
          {questions.map((q, i) => <Question key={q.id} question={q} number={offset + i + 1} choiceOrder={attempt.choiceOrder[q.id]} graded={attempt.graded} response={attempt.answers[q.id] ?? ''} change={value => updateAttempt(prev => ({ ...prev, answers: { ...prev.answers, [q.id]: value } }))}/>)}
          {attempt.graded && <button className="testing-link" onClick={() => scoreHeading.current?.focus()}>Back to results</button>}
        </section>
      })}

      {!attempt.graded && <footer className="testing-controls">{isFull && <div className="button-row"><button className="button button-small button-ghost" disabled={topicIndex === 0} onClick={() => goToTopic(testingTopics[topicIndex - 1])}>Previous topic</button><button className="button button-small" disabled={topicIndex === testingTopics.length - 1} onClick={() => goToTopic(testingTopics[topicIndex + 1])}>Next topic</button></div>}
        <div><p>One point per correct answer. You can grade a partial attempt; unanswered questions count as incorrect.</p><button className="button" disabled={!score.answered} onClick={grade}>{isFull ? 'Grade exam' : 'Grade section'}</button></div>
      </footer>}
      </>}
  </>
}

export default function Csc179App({ written }: { written: boolean }) {
  return <div className="app-shell testing-shell">
    <header className="notebook-header"><a className="notebook-name" href="#/">Spencer Le Bleu</a><nav aria-label="Course navigation"><a href="#/student">All study guides</a></nav></header>
    <main className="testing-exam">{written ? <WrittenPractice/> : <ObjectivePractice/>}</main>
  </div>
}
