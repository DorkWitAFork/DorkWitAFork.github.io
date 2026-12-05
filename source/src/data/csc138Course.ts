import type { Csc138ChapterId, Lesson, QuizQuestion } from '../types'
import { csc138ChapterIds } from '../types'
import { glossary, lessons, quizQuestions } from './course'
import { chapter2ActivityIds, chapter2Glossary, chapter2Lessons, chapter2QuizQuestions } from './courseChapter2'
import { chapter3ActivityIds, chapter3Glossary, chapter3Lessons, chapter3QuizQuestions } from './courseChapter3'
import { chapter4ActivityIds, chapter4Glossary, chapter4Lessons, chapter4QuizQuestions } from './courseChapter4'
import { chapter5ActivityIds, chapter5Glossary, chapter5Lessons, chapter5QuizQuestions } from './courseChapter5'
import { protocolsDeck } from './courseChapter5Protocols'
import { chapter6Glossary, chapter6Lessons, chapter6QuizQuestions, chapter6Worksheets, lanDeck, vlanDeck } from './courseChapter6'
import { chapter7Glossary, chapter7Lessons, chapter7QuizQuestions, chapter7Worksheets, wirelessDeck } from './courseChapter7'

export type Csc138Chapter = {
  id: Csc138ChapterId
  number: string
  title: string
  summary: string
  lessons: Lesson[]
  quizQuestions: QuizQuestion[]
  glossary: Array<[string, string]>
  activityIds: readonly string[]
  sources: Array<[string, string]>
  referenceNotes?: Array<[string, string]>
}

export const csc138Chapters: Record<Csc138ChapterId, Csc138Chapter> = {
  chapter1: {
    id: 'chapter1',
    number: '1',
    title: 'Introduction to Networks',
    summary: 'Build a working mental model before later chapters zoom into each protocol layer.',
    lessons,
    quizQuestions,
    glossary,
    activityIds: ['delay', 'queue', 'protocol'],
    sources: [['Chapter1-Introduction.pdf', 'Primary source for lesson scope, terminology, formulas, and sequence.']],
  },
  chapter2: {
    id: 'chapter2',
    number: '2',
    title: 'Application Layer',
    summary: 'Trace application messages through sockets, HTTP and Web state, email, FTP, DNS, peer-to-peer distribution, and UDP/TCP programs.',
    lessons: chapter2Lessons,
    quizQuestions: chapter2QuizQuestions,
    glossary: chapter2Glossary,
    activityIds: chapter2ActivityIds,
    sources: [
      ['Chapter2-Application-Principles of network applications-Web.pdf', 'Primary source for application principles, Web protocols, caching, and HTTP evolution.'],
      ['Chapter2-Mail-DNS.pdf', 'Primary source for email, SMTP, FTP, DNS hierarchy, records, messages, and security.'],
      ['Chapter2-P2P.pdf', 'Primary source for file-distribution bounds, P2P scaling, and BitTorrent swarm behavior.'],
      ['Chapter2-Socket Programming.pdf', 'Primary source for UDP and TCP socket lifecycles and the Python client-server examples.'],
    ],
  },
  chapter3: {
    id: 'chapter3',
    number: '3',
    title: 'Transport Layer',
    summary: 'Connect processes with ports and UDP, detect corruption with checksums, and build reliable transfer through stop-and-wait and the motivation for pipelining.',
    lessons: chapter3Lessons,
    quizQuestions: chapter3QuizQuestions,
    glossary: chapter3Glossary,
    activityIds: chapter3ActivityIds,
    sources: [
      ['Chapter3-Transport Layer-Intro-MUX-UDP.pdf', 'Primary source for transport services, multiplexing, demultiplexing, UDP, and checksums.'],
      ['Chapter3-Principle of reliable data transfer.pdf', 'Primary source for rdt1.0 through rdt3.0, stop-and-wait performance, and the introduction to pipelining.'],
      ['Chapter3-Principle of reliable data transfer-2.pdf', 'Primary source for pipelining, Go-Back-N, Selective Repeat, and sequence-space safety.'],
      ['Chapter3-Connection-oriented transport TCP.pdf', 'Primary source for TCP segments, byte sequence numbers, RTT estimation, flow control, and connection management.'],
      ['Chapter3-TCP congestion control and transport functionality.pdf', 'Primary source for congestion control, ECN, fairness, delay-based control, and QUIC.'],
    ],
  },
  chapter4: {
    id: 'chapter4', number: '4', title: 'Network Layer: Data Plane',
    summary: 'Trace router internals and IP forwarding; allocate subnets, translate NAT endpoints, tunnel IPv6, program flow rules, and connect middleboxes to Internet architecture.',
    lessons: chapter4Lessons, quizQuestions: chapter4QuizQuestions, glossary: chapter4Glossary, activityIds: chapter4ActivityIds,
    sources: [
      ['Chapter4-Data Plane-Overview-Router.pdf', 'First lecture deck: slides 4–41 cover service models, router architecture, prefix matching, switching, buffering, and scheduling.'],
      ['Chapter4-Data Plane-IP.pdf', 'Primary lecture source: slides 2–23 cover the network layer, IPv4 datagrams, subnets, CIDR, DHCP, and route aggregation.'],
      ['Chapter4-Data Plane-IP-Addressing-Problem.pdf', 'Subnet sizing/allocation review. The .32/26 answer is corrected in the allocation lesson because it violates CIDR alignment.'],
      ['Chapter4-Data Plane-NAT-IPV6.pdf', 'NAT translation, IPv6 header, and IPv4 tunneling. Router fragmentation and payload-length wording are clarified using the textbook.'],
      ['Chapter4-Generalized-Forwarding-Middleboxes.pdf', 'Match/action, OpenFlow, middleboxes, the IP hourglass, NFV, and the end-to-end argument.'],
      ['Chapter4-Generalized-Forwarding-Middleboxes-Problem-Review.pdf', 'NAT, tunnel headers, and constrained flow-table review scenarios.'],
      ['Chaptert 4 - Computer Networking, EBook, Global Edition.pdf', 'Supporting context: Chapter 4 sections 4.1–4.5. Exercises use explicit assumptions and corrected CIDR alignment.'],
    ],
  },
  chapter5: {
    id: 'chapter5', number: '5', title: 'Network Layer: Control Plane',
    summary: 'Compute routes with Dijkstra and Bellman-Ford, then follow a prefix through OSPF, BGP policy and SDN forwarding decisions.',
    lessons: chapter5Lessons, quizQuestions: chapter5QuizQuestions, glossary: chapter5Glossary, activityIds: chapter5ActivityIds,
    sources: [
      ['Chapter5 - Link State Algorithm.pdf', 'Weighted graphs, Dijkstra, shortest-path trees and complexity.'],
      ['Chapter5 - Distance Vector Algorithm.pdf', 'Bellman-Ford, iterative exchange, link changes and algorithm comparison. The DV lesson explains the swapped entries on slide 18.'],
      [protocolsDeck, 'Slides 3–8, 10–23 and 25–37: AS hierarchy, OSPF, BGP and SDN. ICMP and management protocols appear only on roadmap slides.'],
      ['Chaptert 5 - Computer Networking, EBook, Global Edition.pdf', '§§5.1–5.5: algorithms and protocols, including route-selection examples.'],
    ],
    referenceNotes: [
      ['OSPF boundaries', 'Within an area, flood link-state information and compute SPF locally. An ABR connects areas; an ASBR introduces external routes.'],
      ['BGP decisions', 'For the same prefix: filter infeasible routes, then compare the stated policy criteria. Closest exit is a tie-breaker, not a universal rule. Resolve NEXT-HOP to a local interface.'],
      ['SDN interfaces', 'The application reads state and requests policy through the northbound API. Device reports and installed rules use the southbound interface.'],
    ],
  },
  chapter6: {
    id: 'chapter6', number: '6', title: 'Link Layer and LANs',
    summary: 'Check frames for errors, predict who can transmit on a shared channel, and trace a web request across Ethernet, VLANs and routers.',
    lessons: chapter6Lessons, quizQuestions: chapter6QuizQuestions, glossary: chapter6Glossary, activityIds: chapter6Worksheets.map(item => item.id),
    sources: [
      [lanDeck, 'Slides 4–55: frame delivery, parity/checksum/CRC, channel sharing, ALOHA and CSMA timelines, MACs and ARP.'],
      [vlanDeck, 'Slides 3–35: VLANs and tagging, MPLS, data centers, end-to-end web trace and the pure ALOHA derivation.'],
      ['Chapter 6 -Computer Networking, EBook, Global Edition.pdf', '§§6.1–6.7, printed pp. 480–547. §§6.4.2–6.4.3 explain Ethernet frame fields and switch learning assumed in the VLAN deck.'],
    ],
    referenceNotes: [
      ['Error checks', 'Even parity: choose a check bit so the ones count is even. CRC: append r zeros for a degree-r generator, divide by XOR, append the r-bit remainder to the original data. Divide the received codeword without padding.'],
      ['Channel access', 'Slotted ALOHA with N independent backlogged senders: exactly one success has probability Np(1−p)^(N−1). Pure ALOHA has a vulnerable interval of two frame times. Ethernet backoff time = K × 512 / link rate (seconds for bit/s).'],
      ['Local delivery', 'ARP: next-hop IPv4 → local MAC. Switch: (VLAN, MAC) → port. IP router: destination prefix → next hop. Rebuild the link frame at each router.'],
      ['Tags and labels', 'An 802.1Q trunk preserves broadcast domains with a 4-byte tag. An MPLS transit router swaps the incoming label using a local table. Neither operation replaces the ultimate IP address.'],
      ['Cold web request', 'With an off-link DNS server and new TCP connection: DHCP configures; ARP resolves the gateway; DNS finds the web server; TCP connects; HTTP requests the object. State any cached information first.'],
    ],
  },
  chapter7: {
    id: 'chapter7', number: '7', title: 'Wireless and Mobile Networks',
    summary: 'Start with radio links, capacity and Wi-Fi. The current deck then follows packets through cellular scheduling, the mobile core and handover, with Bluetooth, satellite and IoT examples.',
    lessons: chapter7Lessons, quizQuestions: chapter7QuizQuestions, glossary: chapter7Glossary, activityIds: chapter7Worksheets.map(item => item.id),
    sources: [
      [wirelessDeck, 'Current course upload (9th-edition deck): slides 2–48 radio and modulation; 49–119 wireless access, RAN and scheduling; 120–154 core, mobility, Bluetooth, satellite and IoT.'],
      ['Chapter 7 - Computer Networking, EBook, Global Edition.pdf', '8th-edition Global text: §§7.1–7.4 for wireless links, Wi-Fi and cellular background; §§7.5–7.6 for mobility. Use the slide numbers for the newer 5G terminology.'],
    ],
    referenceNotes: [
      ['Power and capacity', 'SNR in dB = signal dBm − noise dBm. Convert to a linear ratio before using C = B log₂(1+S/N). B is the frequency width in Hz; C is in bit/s.'],
      ['Symbols and blocks', 'Bits/symbol = log₂(M). Data elements × bits/symbol × code rate gives information bits for a single stream under the stated overhead assumptions.'],
      ['Wi-Fi access', 'Backoff counts idle slots and freezes while busy. RTS/CTS can reserve airtime near the receiver. A unicast link ACK follows successful DATA after SIFS.'],
      ['Cellular scheduling', 'MT: highest available rate. BET: lowest recent mean. PF: largest current rate / past mean. CQI describes radio quality; QoS describes the service target.'],
      ['Handover', 'AMF coordinates mobility, SMF manages session state, UPF forwards data. With one anchored IP session, the outer downlink endpoint changes to the new base station while the inner destination remains the UE.'],
    ],
  },
}

export const csc138ChapterList = csc138ChapterIds.map(id => csc138Chapters[id])
