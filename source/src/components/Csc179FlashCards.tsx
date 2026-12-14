import { useState } from 'react'
import type { TestingQuestion } from '../data/csc179Final'
import type { WrittenQuestion } from '../data/csc179Written'
import { Icon } from './Icons'

export const format = { choice: 'Multiple choice', boolean: 'True or false', blank: 'Fill in the blank' } as const

export function FlashCardToggle({ checked, onChange }: { checked: boolean; onChange: (enabled: boolean) => void }) {
  return <label className="button button-small button-ghost testing-card-toggle">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}/>
    Flash card version
  </label>
}

type CardProps = { question: TestingQuestion | WrittenQuestion; choices?: readonly string[] }

function FlashCard({ question: q, choices }: CardProps) {
  const [flipped, setFlipped] = useState(false)
  return <button type="button" className="testing-card" onClick={() => setFlipped(!flipped)}
    aria-label={flipped ? 'Show question' : 'Show answer'} aria-describedby={flipped ? 'card-answer' : 'card-question'}>
    <span className="testing-card-inner" data-flipped={flipped}>
      <span className="testing-card-face" aria-hidden={flipped}>
        <span id="card-question">
          <span className="kicker">{'sampleAnswer' in q ? `${q.kind} · Question ${q.id}` : format[q.kind]}</span>
          <strong>{q.prompt}</strong>
          {choices?.map((choice, i) => <span className="testing-card-option" key={choice}><b>{String.fromCharCode(65 + i)}.</b> {choice}</span>)}
        </span>
        <span className="testing-card-hint"><Icon name="reset" size={16}/>Show answer</span>
      </span>
      <span className="testing-card-face testing-card-back" aria-hidden={!flipped}>
        <span id="card-answer">
          {'sampleAnswer' in q ? <>
            <span className="kicker">Sample answer</span>
            <span className="written-sample">{q.sampleAnswer}</span>
          </> : <>
            <span className="kicker">Correct answer</span>
            <strong>{q.accepted[0]}</strong>
            {q.explanation}
          </>}
        </span>
        <span className="testing-card-hint"><Icon name="reset" size={16}/>Show question</span>
      </span>
    </span>
  </button>
}

type DeckProps = CardProps & { index: number; total: number; onChange: (index: number | null) => void }

export function FlashDeck({ question, choices, index, total, onChange }: DeckProps) {
  return <section className="testing-deck" aria-label="Flash cards">
    <p className="lab-note">{'sampleAnswer' in question
      ? 'Try answering in your own words, then flip the card to see one possible answer.'
      : 'Select the card to flip it. Flash cards don’t affect your score.'}</p>
    <FlashCard key={question.id} question={question} choices={choices}/>
    <div className="button-row">
      <button className="button button-small button-ghost" disabled={index === 0} onClick={() => onChange(index - 1)}>Previous card</button>
      <button className="testing-link" onClick={() => onChange(null)}>Exit flash cards</button>
      <button className="button button-small" disabled={index === total - 1} onClick={() => onChange(index + 1)}>Next card</button>
    </div>
  </section>
}
