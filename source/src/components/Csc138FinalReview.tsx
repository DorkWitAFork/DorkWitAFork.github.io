import { useEffect, useState, type ReactNode } from 'react'
import { finalStudyTopics, type FinalStudyTopic } from '../data/csc138FinalGuide'
import { finalReviewQuestions, practiceFinalQuestions } from '../data/csc138FinalReview'
import { NetworkQuiz } from './NetworkQuiz'
import { NetworkWorksheet } from './NetworkWorksheet'
import { RoutingGraphVisual } from './RoutingGraphVisual'
import { MathText } from './MathText'
import './finalReview.css'

// Mount a topic on first use, then retain its answers when the student consults another page.
function ReviewPanel({ active, id, children }: { active: boolean; id?: string; children: ReactNode }) {
  const [visited, setVisited] = useState(active)
  useEffect(() => { if (active) setVisited(true) }, [active])
  return <div id={id} hidden={!active}>{(active || visited) && children}</div>
}

function TopicNotes({ topic }: { topic: FinalStudyTopic }) {
  const { example } = topic
  return <article className="lab-panel final-notes" aria-label={`Guide page ${topic.page}: ${topic.title}`}>
    <header><span className="kicker">Guide p. {topic.page} · {topic.chapters.length > 1 ? 'Chapters' : 'Chapter'} {topic.chapters.join('–')}</span><h2>{topic.title}</h2><p>{topic.overview}</p></header>
    <p className="final-model">{topic.model}</p>
    <h3>How to solve it</h3><ol>{topic.method.map(step => <li key={step}><MathText>{step}</MathText></li>)}</ol>
    <h3>Work the guide example</h3><p>{example.prompt}</p>
    {example.graphSource && <RoutingGraphVisual source={example.graphSource}/>}
    <details><summary>Show the worked example</summary>
      {example.table && <div className="network-table-scroll" tabIndex={0} role="region" aria-label={example.table.caption}><table className="network-table"><caption>{example.table.caption}</caption><thead><tr>{example.table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{example.table.rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table></div>}
      <ol>{example.steps.map(step => <li key={step}><MathText>{step}</MathText></li>)}</ol>
    </details>
    <h3>Explain it aloud</h3><p>{topic.quickCheck[0]}</p><details><summary>Check your reasoning</summary><p>{topic.quickCheck[1]}</p></details>
    <p className="final-links">More examples: {topic.chapters.map(n => <a key={n} href={`#/student/csc138/practice/chapter${n}`}>Chapter {n} practice</a>)}</p>
  </article>
}

function StudyGuide() {
  const [index, setIndex] = useState(0)
  return <div className="labs-stack final-guide-reader">
    <nav className="lab-panel network-workshop-index" aria-label="Study guide topics">
      <label>Choose a guide page<select value={index} onChange={event => setIndex(Number(event.target.value))}>
        {finalStudyTopics.map((topic, i) => <option key={topic.page} value={i}>p. {topic.page} · {topic.title}</option>)}
      </select></label>
      <div className="button-row"><button className="button button-small button-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous topic</button><button className="button button-small button-ghost" disabled={index === finalStudyTopics.length - 1} onClick={() => setIndex(index + 1)}>Next topic</button></div>
      <p role="status" className="lab-note">Page {index + 1} of {finalStudyTopics.length}: {finalStudyTopics[index].title}</p>
    </nav>
    {finalStudyTopics.map((topic, i) => <ReviewPanel key={topic.page} active={i === index}>
      <TopicNotes topic={topic}/>
      <h3 className="final-drill-heading">Try it yourself</h3>
      <p className="lab-note">Use the units in each label. For numerical answers, enter the number without units or thousands separators.</p>
      {topic.drills.map(worksheet => <NetworkWorksheet key={worksheet.id} worksheet={worksheet}/>)}
    </ReviewPanel>)}
  </div>
}

function ExtraPractice() {
  return <>
    <NetworkQuiz questions={finalReviewQuestions} label="EXTRA CHAPTER PRACTICE" title="Routing, links and wireless" instructions="The earlier 12-question set draws more broadly from Chapters 5–7, including cellular scheduling and handover. Use Study guide and Practice final for the topics in the final PDF."/>
    <section className="labs-stack" aria-label="Written final practice">
      <article className="lab-panel"><h2>Written problem: trace one upload</h2><p>H is associated with AP A on VLAN 6 and has a valid IPv4 lease. Its ARP cache is empty. DNS has already returned an off-subnet server address. Draw the first wireless data frame carrying a TCP SYN, the bridged Ethernet frame at the gateway G, and the routing decision inside the AS. Assume no NAT and ordinary three-address infrastructure Wi-Fi. Which addresses name the same endpoints throughout?</p>
        <details><summary>Check your trace</summary><ol><li>H first resolves G’s local IP by ARP within VLAN 6. DNS supplied the server IP, not G’s MAC.</li><li>On the SYN-bearing radio frame, receiver = A, transmitter = H, address 3 = G. On the bridged Ethernet frame the MAC pair is H→G.</li><li>G uses its forwarding entry for the external server prefix. BGP supplied reachability; the internal route resolves the selected next hop to an output.</li><li>A router creates a new link frame on its output. The inner IPv4 source H and server destination persist across these hops.</li></ol></details>
      </article>
      <article className="lab-panel"><h2>Written problem: explain a scheduling choice</h2><p>A cellular scheduler has one free block and two backlogged devices. A can send 16 Mb/s now and has recently averaged 8; B can send 9 Mb/s and has averaged 3. Show the outcome under maximum throughput and proportional fairness. Would either rule alone guarantee a voice packet’s delay bound? Explain your reasoning.</p>
        <details><summary>Check your reasoning</summary><ol><li>Maximum throughput chooses A: 16 &gt; 9 Mb/s.</li><li>Proportional fairness chooses B: its rate-to-history ratio is 9/3=3 versus A’s 16/8=2.</li><li>Neither comparison includes the packet’s delay target, age or priority. A scheduler would need information about service requirements and sufficient available resources to enforce such a bound.</li></ol></details>
      </article>
    </section>
  </>
}

const views = ['Study guide', 'Practice final', 'Extra practice'] as const

export default function Csc138FinalReview() {
  const [view, setView] = useState<typeof views[number]>('Study guide')
  return <div className="page practice-page final-review-page">
    <header className="page-heading"><div><span className="kicker">CSC 138 · Chapters 3–7</span><h1>Final exam review</h1></div><p>Pick a guide page, work its example on paper, then try a new problem. You can switch sections during your practice final and keep your answers. Leaving or reloading the page starts a fresh attempt.</p></header>
    <div className="midterm-source-note"><strong>Course source</strong><span>Bang Tran’s <b>CSC138_Final_Study_Guide.pdf</b> (Fall 2026), pp. 1–12. Chapter 3 starts at congestion control; Chapter 7 covers the introduction and radio physical layer. The exercises below are original practice variants labeled with the guide’s problem codes.</span></div>
    <div role="group" aria-label="Final review sections" className="chapter-switch final-view-switch">{views.map((name, i) => <button type="button" key={name} className={view === name ? 'active' : ''} aria-pressed={view === name} aria-controls={`final-panel-${i}`} onClick={() => setView(name)}>{name}</button>)}</div>
    <ReviewPanel id="final-panel-0" active={view === 'Study guide'}><StudyGuide/></ReviewPanel>
    <ReviewPanel id="final-panel-1" active={view === 'Practice final'}><NetworkQuiz questions={practiceFinalQuestions} label="GUIDE-ALIGNED PRACTICE" title="Practice final: Chapters 3–7" instructions={`${practiceFinalQuestions.length} original exam-style questions cover all 12 guide topics. Use scratch paper for the traces and calculations. Submit all answers to see your score, reasoning and the page to revisit. Your chapter quiz records are separate.`}/></ReviewPanel>
    <ReviewPanel id="final-panel-2" active={view === 'Extra practice'}><ExtraPractice/></ReviewPanel>
  </div>
}
