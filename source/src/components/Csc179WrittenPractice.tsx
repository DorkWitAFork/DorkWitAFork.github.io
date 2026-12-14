import { useEffect, useRef, useState } from 'react'
import { writtenLectures, type WrittenQuestion } from '../data/csc179Written'
import { gradingProviders } from '../data/csc179Providers'
import { checkWithPersonalServer, gradeWrittenAnswer, localGraderAvailability, type Availability } from '../lib/csc179Grader'
import { answerLimit, portableGradingPrompt } from '../lib/csc179Rubric'
import { readWrittenSession, writtenQuestions, writtenStorageKey, type WrittenDraft } from '../lib/csc179WrittenSession'
import { FlashCardToggle, FlashDeck } from './Csc179FlashCards'

const personalProvider: string | undefined = import.meta.env.DEV ? import.meta.env.CSC179_PERSONAL_GRADER : undefined
const aiHelp = {
  checking: 'Checking whether this browser supports on-device AI…',
  available: 'The AI checks your answer on this device.',
  downloadable: 'You can download a browser model to check answers on this device. The download may be large.',
  downloading: 'The browser model is downloading. You can request feedback once it finishes.',
  unavailable: 'On-device AI is unavailable in this browser. Use the rubric above or the grading prompt below.',
}

function WrittenAnswer({ q, draft, save }: { q: WrittenQuestion; draft: WrittenDraft; save: (draft: WrittenDraft) => void }) {
  const [availability, setAvailability] = useState<Availability | 'checking'>(personalProvider ? 'available' : 'checking')
  const [working, setWorking] = useState('')
  const [error, setError] = useState('')
  const [copyNotice, setCopyNotice] = useState('')
  const job = useRef<AbortController | null>(null)
  const { text, feedback } = draft
  const hasAnswer = !!text.trim()
  const needsModel = availability === 'downloadable' || availability === 'downloading'
  useEffect(() => {
    let active = true
    if (!personalProvider) localGraderAvailability().then(state => { if (active) setAvailability(state) })
    return () => { active = false; job.current?.abort(); job.current = null }
  }, [])

  const cancel = () => { job.current?.abort(); job.current = null; setWorking('') }
  const grade = async () => {
    if (!hasAnswer || job.current) return
    const controller = new AbortController()
    job.current = controller
    setError('')
    setWorking(needsModel ? 'Preparing the browser model…' : 'Checking the rubric…')
    try {
      const result = personalProvider ? await checkWithPersonalServer(q, text, controller.signal) : await gradeWrittenAnswer(q, text, controller.signal, fraction => {
        if (!controller.signal.aborted) setWorking(fraction < 1 ? `Downloading model: ${Math.round(100 * fraction)}%` : 'Checking the rubric…')
      })
      if (!controller.signal.aborted) { save({ text, feedback: result }); setAvailability('available') }
    } catch (cause) {
      if (controller.signal.aborted) return
      if (personalProvider && cause instanceof TypeError) setError('Cannot reach the personal grader. Check that the local server is still running.')
      else if (personalProvider && cause instanceof Error) setError(cause.message)
      else if (cause instanceof DOMException && cause.name === 'QuotaExceededError') setError('This answer is too long for the browser model. Try a shorter response or use the grading prompt below.')
      else setError('The AI could not finish this check. Try again, use the rubric, or copy the grading prompt below.')
    } finally {
      if (job.current === controller) { job.current = null; setWorking('') }
    }
  }

  return <article className="lab-panel written-answer" aria-labelledby="written-question">
    <span className="kicker">{q.kind} · Question {q.id}</span><h2 id="written-question" tabIndex={-1}>{q.prompt}</h2>
    <div className="testing-blank"><label htmlFor="written-response">Your written answer</label><textarea id="written-response" rows={q.kind === 'Essay' ? 8 : 5} maxLength={answerLimit} value={text} onChange={event => {
      cancel(); setError(''); setCopyNotice(''); save({ text: event.target.value })
    }}/></div>
    <p className="lab-note">{q.kind === 'Essay' ? 'Develop your reasoning in a few paragraphs.' : 'A few clear sentences are usually enough.'} {text.length.toLocaleString()} / {answerLimit.toLocaleString()} characters.</p>
    <details><summary>Check your answer against the rubric</summary><p>These are suggested study points. Use your own words and examples.</p><ul>{q.rubric.map(point => <li key={point}>{point}</li>)}</ul></details>

    <h3>AI feedback</h3>
    <p className="lab-note">{personalProvider ? `Checking an answer sends this question, its rubric and your response to ${personalProvider} using your API account.` : aiHelp[availability]} This is a practice assessment; compare it with your lecture notes.</p>
    {availability !== 'unavailable' && availability !== 'checking' && <div className="button-row">
      <button className="button button-small" disabled={!hasAnswer || !!working} onClick={grade}>{personalProvider ? `Check with ${personalProvider}` : needsModel ? 'Download model and check answer' : 'Check with on-device AI'}</button>
      {working && <button className="button button-small button-ghost" onClick={cancel}>Cancel AI check</button>}
    </div>}
    <div role="status">{working || error || (feedback ? 'AI rubric feedback is ready below.' : '')}</div>
    {feedback && <section aria-label="AI practice assessment" className="written-feedback">
      <h3>{feedback.checks.every(c => c.mark === 'Met') ? 'Ready for this prompt' : 'Revise this answer'}</h3>
      <p>{feedback.checks.filter(c => c.mark === 'Met').length} of {q.rubric.length} rubric points met.</p>
      <ol>{feedback.checks.map((check, i) => <li key={q.rubric[i]}><strong>{check.mark}:</strong> {q.rubric[i]}<p>{check.note}</p></li>)}</ol>
      <p><strong>Next step:</strong> {feedback.nextStep}</p>
    </section>}

    <details><summary>Use a grading prompt in another AI tool</summary>
      <p>Copy the question, rubric and your answer, then paste them into an AI tool you choose. Copying the prompt does not send it.</p>
      {hasAnswer ? <><div className="testing-blank"><label htmlFor="written-grading-prompt">Grading prompt</label><textarea id="written-grading-prompt" readOnly rows={4} value={portableGradingPrompt(q, text)}/></div>
        <button className="button button-small button-ghost" onClick={async () => {
          try { await navigator.clipboard.writeText(portableGradingPrompt(q, text)); setCopyNotice('Grading prompt copied.') }
          catch { setCopyNotice('Select the grading prompt above and copy it manually.') }
        }}>Copy grading prompt</button><span className="lab-note" role="status">{copyNotice}</span></> : <p>Write an answer first to prepare your prompt.</p>}
    </details>
  </article>
}

function PersonalGraderSetup() {
  const [index, setIndex] = useState(Math.max(0, gradingProviders.findIndex(p => p.label === personalProvider)))
  const provider = gradingProviders[index]
  return <details className="written-setup"><summary>Set up your own AI provider</summary>
    <p>No key is needed to write answers or use the rubric. For feedback from your own API account, run a private copy of the grader on your computer. Never enter your key on this website.</p>
    <label>Show setup instructions for <select value={index} onChange={e => setIndex(Number(e.target.value))}>{gradingProviders.map((p, i) => <option key={p.id} value={i}>{p.label}</option>)}</select></label>
    <ol>
      <li>Install <a href="https://nodejs.org/en/download">Node.js 22</a>. Download or clone <a href="https://github.com/DorkWitAFork/DorkWitAFork.github.io">the website repository</a>. Open a terminal in its <code>source</code> folder and run <code>npm ci</code> once.</li>
      <li>Create a <a href={provider.keysUrl}>{provider.label} API key</a>. In your home folder, outside the repository, create <code>.env.csc179.local</code>. Replace the placeholder below with your key. If you use WSL, use your WSL home folder; on Windows use <code>%USERPROFILE%</code>.<pre><code>{provider.keyVar}=your-key-here</code></pre>On macOS, Linux or WSL, run <code>chmod 600 ~/.env.csc179.local</code>.</li>
      <li>From <code>source</code>, run <code>npm run dev:{provider.id}</code>. Open <a href="http://127.0.0.1:5174/#/student/csc179/written">your local Written practice page</a> and select <strong>Check with {provider.label}</strong>. Press Ctrl+C in the terminal to stop. Restart after changing keys.</li>
    </ol>
    <p>Each check sends the selected question, rubric and answer to {provider.label}. Its API pricing and data policies apply. Local drafts are saved separately from drafts on this site.</p>
    <p className="lab-note">Default model: <code>{provider.defaultModel}</code>. To use another model that supports structured JSON, set <code>{provider.modelVar}</code> alongside your key. For another provider, use “Use a grading prompt in another AI tool” below your answer.</p>
  </details>
}

export default function Csc179WrittenPractice() {
  const [session, setSession] = useState(readWrittenSession)
  const [cardId, setCardId] = useState<string | null>(null)
  const [canSave, setCanSave] = useState(true)
  const index = writtenQuestions.findIndex(q => q.id === (cardId ?? session.current))
  const question = writtenQuestions[index]
  const lectureIndex = writtenLectures.findIndex(lecture => lecture.questions.includes(question))
  const lecture = writtenLectures[lectureIndex]
  useEffect(() => {
    try { localStorage.setItem(writtenStorageKey, JSON.stringify(session)); setCanSave(true) }
    catch { setCanSave(false) }
  }, [session])
  const select = (id: string) => {
    if (cardId) setCardId(id)
    else setSession(prev => ({ ...prev, current: id }))
  }
  const step = (offset: number) => {
    select(writtenQuestions[index + offset].id)
    requestAnimationFrame(() => document.getElementById('written-question')?.focus())
  }

  return <>
    <header className="testing-intro"><p className="kicker">CSC 179 · Dr. Ahmed Salem</p><h1>Written practice</h1>
      <p>Work through the {writtenQuestions.length} short-answer and essay prompts in <cite>Study Guide Questions.docx</cite>. Write a response, then compare it with the rubric or request AI feedback.</p>
      <a className="testing-link" href="#/student/csc179/final">Return to the scored practice exam</a>
    </header>
    {!cardId && <PersonalGraderSetup/>}
    <nav className="testing-picker written-picker" aria-label="Written practice navigation">
      <div className="written-mode button-row">
        <strong role="status">{cardId ? `Card ${index + 1} of ${writtenQuestions.length}` : `${lecture.questions.filter(q => session.drafts[q.id]?.text.trim()).length} of ${lecture.questions.length} responses drafted in Lecture ${lectureIndex + 1}.`}</strong>
        <FlashCardToggle checked={!!cardId} onChange={enabled => setCardId(enabled ? session.current : null)}/>
      </div>
      <label className="testing-picker-field">Lecture<select value={lectureIndex} onChange={e => select(writtenLectures[Number(e.target.value)].questions[0].id)}>{writtenLectures.map((l, i) => <option key={l.title} value={i}>{i + 1}. {l.title}</option>)}</select></label>
      <label className="testing-picker-field">Study guide question<select value={question.id} onChange={e => select(e.target.value)}>{lecture.questions.map(q => <option key={q.id} value={q.id}>{q.id} · {q.prompt}</option>)}</select></label>
    </nav>
    {cardId ? <FlashDeck question={question} index={index} total={writtenQuestions.length}
      onChange={next => setCardId(next === null ? null : writtenQuestions[next].id)}/> : <>
    <p className="lab-note">{canSave ? 'This browser saves your written answers and feedback.' : 'Browser storage is unavailable. Copy your work before leaving.'}</p>
    <WrittenAnswer key={question.id} q={question} draft={session.drafts[question.id] ?? { text: '' }} save={draft => {
      setSession(prev => ({ ...prev, drafts: { ...prev.drafts, [question.id]: draft } }))
    }}/>
    <div className="button-row"><button className="button button-small button-ghost" disabled={index === 0} onClick={() => step(-1)}>Previous question</button><button className="button button-small" disabled={index === writtenQuestions.length - 1} onClick={() => step(1)}>Next question</button></div>
    </>}
  </>
}
