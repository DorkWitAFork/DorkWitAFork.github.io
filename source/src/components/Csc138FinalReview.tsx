import { finalReviewQuestions } from '../data/csc138FinalReview'
import { NetworkQuiz } from './NetworkQuiz'

export default function Csc138FinalReview() {
  return <div className="page practice-page">
    <header className="page-heading"><div><span className="kicker">CSC 138 · Chapters 5–7</span><h1>Final exam practice</h1></div><p>Try the mixed set without notes. Sketch the path, label the units and write down why the closest alternative is wrong. These original problems cover the uploaded material; they are not an official exam outline.</p></header>
    <nav className="chapter-switch" aria-label="Targeted practice before the final">{[5, 6, 7].map(n => <a className="button button-ghost" key={n} href={`#/student/csc138/practice/chapter${n}`}>Chapter {n} practice</a>)}</nav>
    <NetworkQuiz questions={finalReviewQuestions} label="MIXED REVIEW" title="Routing, links and wireless" instructions={`${finalReviewQuestions.length} new scenarios. Submit all answers for your score and worked explanations. A mixed attempt is scored here, separately from your chapter quiz records.`}/>
    <section className="labs-stack" aria-label="Written final practice">
      <article className="lab-panel"><h2>Written problem: trace one upload</h2><p>H is associated with AP A on VLAN 6 and has a valid IPv4 lease. Its ARP cache is empty. DNS has already returned an off-subnet server address. Draw the first wireless data frame carrying a TCP SYN, the bridged Ethernet frame at the gateway G, and the routing decision inside the AS. Assume no NAT and ordinary three-address infrastructure Wi-Fi. Which addresses name the same endpoints throughout?</p>
        <details><summary>Check your trace</summary><ol><li>H first resolves G’s local IP by ARP within VLAN 6. DNS supplied the server IP, not G’s MAC.</li><li>On the SYN-bearing radio frame, receiver = A, transmitter = H, address 3 = G. On the bridged Ethernet frame the MAC pair is H→G.</li><li>G uses its forwarding entry for the external server prefix. BGP supplied reachability; the internal route resolves the selected next hop to an output.</li><li>A router creates a new link frame on its output. The inner IPv4 source H and server destination persist across these hops.</li></ol></details>
      </article>
      <article className="lab-panel"><h2>Written problem: explain a scheduling choice</h2><p>A cellular scheduler has one free block and two backlogged devices. A can send 16 Mb/s now and has recently averaged 8; B can send 9 Mb/s and has averaged 3. Show the outcome under maximum throughput and proportional fairness. Would either rule alone guarantee a voice packet’s delay bound? Explain your reasoning.</p>
        <details><summary>Check your reasoning</summary><ol><li>Maximum throughput chooses A: 16 &gt; 9 Mb/s.</li><li>Proportional fairness chooses B: its rate-to-history ratio is 9/3=3 versus A’s 16/8=2.</li><li>Neither comparison includes the packet’s delay target, age or priority. A scheduler would need information about service requirements and sufficient available resources to enforce such a bound.</li></ol></details>
      </article>
    </section>
  </div>
}
