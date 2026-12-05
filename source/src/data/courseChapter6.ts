import type { Lesson, QuizQuestion } from '../types'
import type { NetworkWorksheet } from './networkWorksheets'

export const lanDeck = 'Chapter6 - Introduction-LAN.pdf'
export const vlanDeck = 'Chapter6_VLAN.pdf'
const source = (deck: string, pages: string, section: string) => `${deck}, slides ${pages}; textbook §${section}`

export const chapter6Lessons: Lesson[] = [
  {
    id: 'ch6-one-link', number: '01', title: 'Deliver a Datagram Across One Link', eyebrow: 'Frame, interface and neighbor', minutes: 16,
    summary: 'Trace what a network interface sends and what a router replaces between successive links.',
    objectives: ['Distinguish a frame from its datagram', 'Identify link-local services and their limits'],
    sections: [
      { title: 'One datagram, several frames', body: 'A link joins adjacent nodes. On a laptop-to-AP wireless link the interface puts an IP datagram inside a Wi-Fi frame. On a router’s Ethernet output, the outgoing frame follows Ethernet rules instead. Link headers, trailers, and even the reliability service can change along one IP path.' },
      { title: 'What the adapter does', body: 'The sending NIC frames the data, computes error-check bits and, on a shared channel, follows a medium-access rule. The receiving adapter checks the frame, removes its link wrapper and passes the payload up. Some link protocols acknowledge and retry locally. Others discard corrupted frames and leave recovery to a higher layer.' },
      { title: 'Exam distinction: which two endpoints?', body: 'A successful link-layer ACK from an access point says the AP received a frame. It says nothing about delivery at a distant web server. Local flow control paces neighboring interfaces; end-to-end flow control protects the receiver across the whole path. Full duplex permits both ends of one link to send at once; half duplex does not.' },
    ], keyTerms: ['frame', 'datagram', 'network interface card', 'medium access', 'full duplex'], source: source(lanDeck, '4–9', '6.1'),
  },
  {
    id: 'ch6-parity-checksum', number: '02', title: 'Detect and Locate Bit Errors', eyebrow: 'What does a passing check prove?', minutes: 22,
    summary: 'Use even parity, a row-and-column check and a checksum to reason about corrupted data.',
    objectives: ['Compute parity bits', 'Locate a single flipped bit', 'Distinguish detection from correction'],
    sections: [
      { title: 'Redundancy at the receiver', body: 'The sender derives extra bits from the data. The receiver checks the combination that actually arrived, including the transmitted check bits. A mismatch detects an error. A match only says the received pattern passes this check: some changes turn a valid pattern into another valid pattern.' },
      { title: 'One bit versus a grid', body: 'With even parity, data 1011 contains three ones, so append 1 to make four. One flipped bit makes the count odd; two flips preserve parity. Protect each row and each column of a grid instead. Under the assumption of one changed data bit, a failing row and a failing column locate it at their intersection. Four flips at the corners of a rectangle can leave every row and column even.' },
      { title: 'The Internet checksum uses different arithmetic', body: 'Add 16-bit words with one’s-complement addition: carry out of the top bit wraps into the bottom bit. Complement the sum to form the check word. For 0xFFFF and 0x0001 the wrapped sum is 0x0001 and the checksum is 0xFFFE. Including the check word at the receiver gives all ones for a passing check. Swapping two words preserves their sum, so this check cannot distinguish every ordering error.' },
    ], keyTerms: ['even parity', 'two-dimensional parity', 'forward error correction', 'one’s-complement checksum'], source: source(lanDeck, '11–14', '6.2.1–6.2.2'),
  },
  {
    id: 'ch6-crc', number: '03', title: 'Construct and Check a CRC', eyebrow: 'Polynomial division by XOR', minutes: 25,
    summary: 'Choose the right number of check bits, form a codeword, and interpret the receiver’s remainder.',
    objectives: ['Derive r from a generator', 'Perform modulo-2 division', 'Interpret a zero remainder without claiming guaranteed delivery'],
    sections: [
      { title: 'Reserve space first', body: 'A generator G of degree r has r+1 bits. For G=1011, r=3. Shift data D left by r positions, then divide the padded bits by G using XOR: align leading ones and cancel them without borrowing. Keep exactly r remainder bits, including leading zeros.' },
      { title: 'A worked division', body: 'For data 1101 and generator 1011, start with 1101000. Each successive line below shows the bits left after canceling the leftmost 1. The remainder is 001, so send the original data followed by 001, or 1101001.', code: { label: 'Remainder after each aligned XOR', language: 'bits', content: '1101000   start\n0110000   XOR 1011000\n0011100   XOR 0101100\n0001010   XOR 0010110\n0000001   XOR 0001011' } },
      { title: 'Test the whole received word', body: 'Divide the received codeword directly by the same G; do not append three more zeros. An undamaged 1101001 gives 000. A nonzero remainder detects corruption but does not identify which bit to repair. For a conventional degree-r generator with nonzero constant term, all burst errors of length at most r are detected. Longer bursts can also be detected, but not all are guaranteed.' },
    ], keyTerms: ['CRC', 'generator', 'degree', 'remainder', 'codeword', 'burst error'], source: source(lanDeck, '15–16', '6.2.3'),
  },
  {
    id: 'ch6-multiple-access', number: '04', title: 'Share a Channel: Partition or Contend?', eyebrow: 'TDMA, FDMA and ALOHA', minutes: 27,
    summary: 'Compare predictable reservations with random attempts, then calculate the chance that a slot carries useful data.',
    objectives: ['Compare channel access at low and high load', 'Work an ALOHA timeline', 'Calculate the probability of exactly one transmission'],
    sections: [
      { title: 'Partitioning leaves idle shares', body: 'On a shared 12 Mb/s link with four equal TDMA slots, a station can send at 12 Mb/s during its own slot but averages 3 Mb/s over complete rounds, ignoring overhead. An idle station’s slot remains unused. FDMA instead reserves frequency bands concurrently. Both avoid collisions between assigned shares; neither automatically lends an idle share to another station.' },
      { title: 'Slotted ALOHA: count exactly one', body: 'Assume N backlogged stations attempt independently with probability p at a slot boundary. For one specified station to succeed, it sends and the other N−1 stay quiet: p(1−p)^(N−1). For any station to succeed multiply by N. With N=3 and p=1/2, the results are 1/8 and 3/8. Two or more attempts collide; zero attempts leave the slot empty. With p=1/N the maximum approaches 1/e for many stations.' },
      { title: 'Pure ALOHA: look on both sides', body: 'Without slot boundaries a frame starts as soon as it is ready. For duration T, any other start less than T before or after its start overlaps it. The vulnerable interval is 2T; the large-population optimum is about 1/(2e), versus 1/e with slots. To solve a trace, draw each occupied interval first. Two frames that merely meet at an endpoint do not overlap in the worksheet model.' },
    ], keyTerms: ['TDMA', 'FDMA', 'slotted ALOHA', 'pure ALOHA', 'vulnerable interval'], source: `${source(lanDeck, '18–30', '6.3.1–6.3.2')}; ${vlanDeck} slide 35`,
  },
  {
    id: 'ch6-carrier-sense', number: '05', title: 'Carrier Sensing, Backoff and Taking Turns', eyebrow: 'The signal takes time to arrive', minutes: 24,
    summary: 'Predict a collision despite an idle local channel and explain what collision detection saves.',
    objectives: ['Use propagation delay in a transmission trace', 'Compute an Ethernet backoff interval', 'Contrast contention with polling and token passing'],
    sections: [
      { title: 'Whose channel is idle?', body: 'A starts at time 0 and its signal takes 0.2 units to reach B. If B listens at 0.1, it still senses idle and can start transmitting. Plain CSMA senses before sending but does not stop an ongoing frame. On shared half-duplex Ethernet, CSMA/CD detects overlap while sending, jams and aborts early. Dedicated switched full-duplex links do not run this collision procedure.' },
      { title: 'Convert slot times to seconds', body: 'After the third collision, binary exponential backoff permits K from 0 through 7. For K=3, the wait is 3×512 bit times. At 10 Mb/s this is 1,536/10,000,000 seconds, or 153.6 microseconds, before sensing again. In the lecture approximation, efficiency ≈ 1/(1+5·tprop/ttrans); reducing propagation time relative to frame duration reduces time lost to collisions.' },
      { title: 'Give out turns', body: 'Polling asks one station at a time whether it has data. Token passing transfers permission to transmit among stations. Both avoid ordinary simultaneous transmissions, but waiting and control traffic cost time. If a controller fails or a token is lost, progress depends on a recovery mechanism. Under light load, a single active station can be better served by contention than by waiting for its turn.' },
    ], keyTerms: ['CSMA', 'CSMA/CD', 'propagation delay', 'binary exponential backoff', 'polling', 'token'], source: source(lanDeck, '31–41', '6.3.2–6.3.3'),
  },
  {
    id: 'ch6-arp-hop', number: '06', title: 'Trace IP and MAC Addresses Across a Router', eyebrow: 'ARP resolves the next hop', minutes: 25,
    summary: 'Trace a local broadcast, its unicast reply, and the new Ethernet frame on the far side of a router.',
    objectives: ['Select the right IPv4 address to resolve', 'Track link and network addresses separately', 'Explain what an ARP cache stores'],
    sections: [
      { title: 'Different address spaces', body: 'An IPv4 address describes a network-layer interface using a hierarchical prefix. A typical Ethernet MAC is a 48-bit link-layer address. ARP maps a local next-hop IPv4 address to its MAC for a limited time. This is neither DNS name resolution nor a switch’s MAC-to-port table.' },
      { title: 'On-link destination', body: 'A sends an Ethernet broadcast to FF:FF:FF:FF:FF:FF asking which interface owns B’s IPv4 address. B normally replies by unicast to A. A caches the mapping and can address subsequent frames to B without asking each time. The cache’s expiration is a duration; it is not the TTL field in an IP header.' },
      { title: 'Off-link destination', body: 'A wants to reach a server on another subnet. Its routing decision selects gateway G, so the ARP target on A’s LAN is G’s local IP. Frame one has MAC source A and destination G-in, but the datagram has IP source A and destination server. G removes the frame, decrements IP TTL, selects its output and sends a new frame from G-out to the next neighbor. Without NAT, neither IP endpoint changes.' },
    ], keyTerms: ['MAC address', 'ARP cache', 'broadcast', 'unicast', 'next hop'], source: source(lanDeck, '43–55', '6.4.1'),
  },
  {
    id: 'ch6-ethernet-vlan', number: '07', title: 'Learn MAC Addresses and Separate VLANs', eyebrow: 'Learn the source, look up the destination', minutes: 27,
    summary: 'Predict which ports see a frame, then follow an 802.1Q tag across a trunk.',
    objectives: ['Apply Ethernet learning and flooding', 'Distinguish access and trunk ports', 'Explain when routing is required'],
    sections: [
      { title: 'Read the frame and learn', body: 'Ethernet carries destination and source MAC addresses, a type field, a payload and a frame check sequence. A learning switch records the incoming source MAC and port in that VLAN. It looks up the destination: a known destination on another port is forwarded there; one on the ingress port is filtered; an unknown unicast is flooded to other eligible ports in the VLAN. Broadcasts also stay within the VLAN.' },
      { title: 'Follow a first reply', body: 'Hosts A and B occupy access ports 1 and 2 of VLAN 10. Port 3 belongs to VLAN 20. With an empty table, A’s first frame to B teaches A→1; B receives the flood and port 3 does not. B’s reply teaches B→2, and the switch already knows how to unicast the reply to port 1. A switch can make these decisions without knowing an IP subnet mask.' },
      { title: 'Carry one VLAN across switches', body: 'When VLANs 10 and 20 share a trunk, a tagged frame identifies its VLAN. An 802.1Q tag adds four bytes: a two-byte tag protocol identifier (typically 0x8100) and two bytes of control information including a 12-bit VLAN ID. The frame check sequence is recalculated. Under the tagged-trunk/untagged-access model, a frame loses the tag when it leaves an access port. A trunk extends both broadcast domains separately; routing connects devices in different VLANs.' },
    ], keyTerms: ['self-learning switch', 'unknown unicast', 'broadcast domain', 'VLAN', 'access port', '802.1Q trunk'], source: source(vlanDeck, '3–8, 27', '6.4.2–6.4.4 (Ethernet and switching background included)'),
  },
  {
    id: 'ch6-mpls', number: '08', title: 'Trace an MPLS Label-Switched Path', eyebrow: 'Push, swap and pop', minutes: 18,
    summary: 'Use a label table to follow a datagram and explain how that path can differ from its ordinary IP route.',
    objectives: ['Read incoming-label and outgoing-label columns', 'Distinguish a label from an IP destination', 'Explain explicit and backup paths'],
    sections: [
      { title: 'What travels on the wire', body: 'The ingress router classifies a datagram and pushes an MPLS label-stack entry between the link and IP headers. The entry carries a 20-bit label, traffic class, bottom-of-stack flag and TTL. The IP header stays in the packet. A transit label-switching router uses its incoming label context to find the output and next label.' },
      { title: 'Read a local table', body: 'Ingress pushes label 16. The next router’s row reads “in 16, out 28, interface 2”: send on 2 with label 28. If the next row says “in 28, pop, interface 1”, remove the top label and send on 1. Label 16 need not mean the same thing at another router. Look up the label that arrives, not the one that left the original ingress.' },
      { title: 'Why select this path?', body: 'An operator can send two classes with the same IP destination along different label-switched paths, or precompute a backup. In the lecture example, extensions to link-state advertisements carry traffic-engineering information such as available bandwidth, and RSVP-TE sets up forwarding state. Signaling a path and using its labels on each packet are separate operations.' },
    ], keyTerms: ['MPLS', 'label-switched path', 'push', 'swap', 'pop', 'RSVP-TE'], source: source(vlanDeck, '10–15', '6.5.1'),
  },
  {
    id: 'ch6-datacenter', number: '09', title: 'Read a Data Center Path', eyebrow: 'Rack capacity and redundant paths', minutes: 18,
    summary: 'Distinguish backend selection from packet forwarding and find the bottleneck for simultaneous rack traffic.',
    objectives: ['Trace a path through a top-of-rack switch', 'Compute an uplink limit', 'Distinguish multipath, redundancy and load balancing'],
    sections: [
      { title: 'From server to border', body: 'Servers attach to a top-of-rack (ToR) switch. Higher-tier switches connect racks, and border routers reach outside networks. Two servers in the same rack can exchange traffic without using a rack uplink. A load balancer chooses a backend for a client request; that decision is distinct from choosing links across the fabric.' },
      { title: 'Oversubscription example', body: 'Eight hosts each offer 10 Gb/s to other racks. Their ToR has two independent 20 Gb/s uplinks. Even with perfect load distribution, 80 Gb/s of demand shares 40 Gb/s of capacity, a 2:1 oversubscription ratio. Losing one uplink can preserve connectivity but cuts that outbound capacity to 20 Gb/s.' },
      { title: 'What multiple paths buy', body: 'Disjoint paths improve resilience and can carry concurrent flows. They do not guarantee that one flow achieves their summed capacities. The slides also connect rack placement to traffic demand, ECN marks to transport congestion control, and RoCE to remote direct memory access over Ethernet.' },
    ], keyTerms: ['top-of-rack switch', 'oversubscription', 'multipath', 'load balancer', 'ECN'], source: source(vlanDeck, '17–22', '6.6'),
  },
  {
    id: 'ch6-web-trace', number: '10', title: 'From an Empty Cache to an HTTP Response', eyebrow: 'Put the protocol stack together', minutes: 24,
    summary: 'Work backward from a web request to identify which address, name or connection the host needs at each step.',
    objectives: ['Order DHCP, ARP, DNS, TCP and HTTP under stated assumptions', 'Name the IP and MAC destinations at each stage', 'Identify the first unmet dependency in a trace'],
    sections: [
      { title: 'State the assumptions', body: 'Use the lecture’s wired IPv4 model: a new client, no lease, empty ARP and DNS caches, off-subnet DNS and web servers, plain HTTP over a new TCP connection. DHCP runs over UDP and supplies an address, mask, gateway and resolver. A cached lease, local resolver, or an existing TCP connection would change the trace.' },
      { title: 'Send the DNS query', body: 'The IP destination is the DNS resolver. To put that datagram on the first Ethernet link, the host needs its gateway’s MAC. It broadcasts an ARP request for the gateway, receives the reply, then unicasts the DNS-bearing frame to that MAC. The resolver returns the server’s IP. A switch learns MAC-to-port mappings during these exchanges.' },
      { title: 'Establish transport, then request the page', body: 'The client sends TCP SYN to the server, receives SYN-ACK and acknowledges it. It can then send the HTTP request and receive the response. If DNS succeeds but no SYN-ACK arrives, the name lookup has already worked; the trace has not yet shown an established TCP connection. Do not blame a missing HTTP response on DNS solely because the page failed to load.' },
    ], keyTerms: ['DHCP', 'ARP', 'DNS', 'TCP handshake', 'HTTP request', 'encapsulation'], source: source(vlanDeck, '24–31', '6.7'),
  },
]

export const chapter6Glossary: Array<[string, string]> = [
  ['Frame', 'One link-layer transmission unit. A router creates a new one for its output link.'], ['EDC', 'Redundancy used for error detection or correction. A passing check need not imply perfect data.'],
  ['CRC degree r', 'The generator has r+1 bits; the check field has r bits.'], ['CSMA/CD', 'Sense before sending; on a shared half-duplex Ethernet, detect a collision and abort early.'],
  ['ARP', 'Resolve a local next-hop IPv4 address to its link-layer address.'], ['Switch table', 'Maps a source MAC learned in a VLAN to the ingress port; later used for destination lookups.'],
  ['VLAN', 'Logical link-layer broadcast domain. Crossing to another VLAN generally requires routing.'], ['Trunk', 'A link that can carry multiple VLANs, using tags to distinguish them.'],
  ['MPLS label', 'Locally meaningful forwarding identifier; the underlying IP destination remains in the datagram.'], ['ToR', 'Top-of-rack switch connecting rack servers to the data center fabric.'],
]

export const chapter6QuizQuestions: QuizQuestion[] = [
  { id: 'ch6-q1', prompt: 'A Wi-Fi client receives a link ACK from its AP for a frame containing a TCP segment. What has been confirmed?', choices: ['The remote process read the bytes', 'The AP received the frame on this link', 'Every IP router forwarded the segment', 'TCP can discard its unacknowledged bytes'], answer: 1, explanation: 'Link reliability ends at the neighboring interface. Only a later end-to-end TCP ACK supplies transport-level evidence.' },
  { id: 'ch6-q2', prompt: 'Even parity protects 10110. Which parity bit is appended, and will this check always detect two flipped data bits?', choices: ['0; yes', '1; yes', '0; no', '1; no'], answer: 3, explanation: 'The data contains three ones, so add 1. Flipping two bits preserves parity whether the ones count changes by two or stays unchanged.' },
  { id: 'ch6-q3', prompt: 'One data bit changed in a two-dimensional even-parity grid; only row 3 and column 2 fail. What can the receiver infer?', choices: ['Flip row 3, column 2 under the one-bit assumption', 'Flip both parity bits instead', 'The entire third row was inverted', 'CRC retransmission is required to locate the bit'], answer: 0, explanation: 'Only the intersection contributes to both failed checks. Without the single-error assumption this diagnosis is not unique.' },
  { id: 'ch6-q4', prompt: 'The 16-bit words are 0xFFFF and 0x0001. With end-around carry, what checksum is transmitted?', choices: ['0x0000', '0xFFFF', '0xFFFE', '0x0001'], answer: 2, explanation: 'The raw sum is 0x10000. Fold the carry into the low word to get 0x0001, then complement it.' },
  { id: 'ch6-q5', prompt: 'Data is 1011; the CRC generator is 1101. Which string is divided at the sender?', choices: ['1011', '1011000', '10110000', '1101000'], answer: 1, explanation: 'The generator has degree 3. Append three zeros to the data, not four zeros or a copy of the generator.' },
  { id: 'ch6-q6', prompt: 'A degree-3 CRC receiver obtains remainder 000 on the received word. Which conclusion is justified?', choices: ['It located a one-bit error', 'The payload matches the sender with certainty', 'It must append three zeros and divide again', 'It detected no error; a changed codeword can still pass'], answer: 3, explanation: 'A multiple of the generator has zero remainder. Some error patterns are also multiples of the generator.' },
  { id: 'ch6-q7', prompt: 'Five users reserve equal TDMA slots on a 20 Mb/s link. Only one user has a backlog. Without reassignment or overhead, what average rate can it sustain?', choices: ['20 Mb/s', '5 Mb/s', '4 Mb/s', '1 Mb/s'], answer: 2, explanation: 'It sends at 20 Mb/s during one fifth of each round: 4 Mb/s averaged over time.' },
  { id: 'ch6-q8', prompt: 'Three backlogged nodes independently transmit with probability 1/2 in a slot. What is the probability that the slot is successful for any node?', choices: ['3/8', '1/8', '1/2', '7/8'], answer: 0, explanation: 'One specified sender succeeds with probability (1/2)(1/2)²=1/8. Three mutually exclusive choices of sender give 3/8.' },
  { id: 'ch6-q9', prompt: 'Equal-length frames take 1 ms. In pure ALOHA one starts at 10 ms. Which other start overlaps it?', choices: ['8.9 ms', '11.1 ms', '9.4 ms', '12.0 ms'], answer: 2, explanation: 'The earlier frame lasts until 10.4 ms. A start between 9 and 11 ms overlaps the frame starting at 10 ms.' },
  { id: 'ch6-q10', prompt: 'Two distant stations both sense idle and begin sending less than one propagation delay apart. Why can CSMA still collide?', choices: ['Propagation is instantaneous but ACKs are late', 'Neither has yet heard the other’s signal', 'The channel has already allocated them equal slots', 'Carrier sensing requires IP addresses'], answer: 1, explanation: 'Carrier sense is local. A remote transmission can already have begun without its first bit reaching this station.' },
  { id: 'ch6-q11', prompt: 'After a third collision on shared 100 Mb/s Ethernet a station draws K=5. With 512 bit times per backoff slot, what delay does K represent?', choices: ['2.56 μs', '5.12 μs', '256 μs', '25.6 μs'], answer: 3, explanation: '5×512=2,560 bit times. Dividing by 100 million bit/s gives 25.6 μs, before any further deferral.' },
  { id: 'ch6-q12', prompt: 'Which change removes normal CSMA/CD collisions on an Ethernet edge link?', choices: ['Use a dedicated full-duplex link to a switch', 'Double the backoff window', 'Add a VLAN tag to every frame', 'Replace the IP header checksum with a CRC'], answer: 0, explanation: 'Each direction can transmit independently on a dedicated full-duplex link; there is no shared half-duplex collision domain.' },
  { id: 'ch6-q13', prompt: 'A token holder has no data. Why can another backlogged station still have to wait?', choices: ['It lacks a matching ARP entry', 'A collision always occupies the next slot', 'The token must travel to it before it may transmit', 'Each station permanently owns a frequency band'], answer: 2, explanation: 'Taking turns prevents ordinary collisions but introduces token circulation delay and control overhead.' },
  { id: 'ch6-q14', prompt: 'A sends to an off-subnet server via R. A knows the server IP but has an empty ARP cache. What is the first ARP target?', choices: ['The server IP', 'R’s interface IP on A’s LAN', 'The DNS resolver’s MAC', 'R’s outgoing MAC on the server LAN'], answer: 1, explanation: 'A must deliver the first frame to its IP next hop. ARP for that local router interface stays on A’s LAN.' },
  { id: 'ch6-q15', prompt: 'R forwards from one Ethernet LAN to another without NAT. Which pair of fields normally changes?', choices: ['Both endpoint IPs', 'The application ports', 'The destination IP and DNS name', 'The source and destination Ethernet MACs'], answer: 3, explanation: 'The new link needs a new frame. IP endpoints remain the same, though TTL and the IPv4 header checksum change.' },
  { id: 'ch6-q16', prompt: 'Switch port 2 receives A→B in VLAN 10 with no learned entries. Which new entry comes from this first frame?', choices: ['(VLAN 10, A) → 2', '(VLAN 10, B) → 2', 'A’s IP → B’s MAC', 'B’s IP → VLAN 10'], answer: 0, explanation: 'The incoming source reveals where A is. The unknown destination is flooded to other eligible VLAN 10 ports.' },
  { id: 'ch6-q17', prompt: 'A tagged trunk carries VLAN 12 and VLAN 14. A broadcast from VLAN 12 crosses it. Which hosts should receive the broadcast on the second switch?', choices: ['Every host on both VLANs', 'Only access ports in VLAN 14', 'Eligible hosts in VLAN 12', 'No hosts until a router removes the tag'], answer: 2, explanation: 'The trunk preserves VLAN membership. Layer-2 flooding extends VLAN 12 across switches, not into VLAN 14.' },
  { id: 'ch6-q18', prompt: 'An Ethernet frame occupies 100 bytes from destination MAC through FCS before tagging. With one 802.1Q tag and unchanged payload, how large is it?', choices: ['102 bytes', '104 bytes', '108 bytes', '112 bytes'], answer: 1, explanation: 'TPID and tag control information add 4 bytes in total. The FCS is recalculated, not appended a second time.' },
  { id: 'ch6-q19', prompt: 'An MPLS router receives label 21. Its row says “in 21, out 33, interface 2.” What leaves the router?', choices: ['Label 21 through interface 33', 'An IP packet with destination 33', 'Label 2 through interface 21', 'Label 33 through interface 2'], answer: 3, explanation: 'The incoming label is the lookup key. Swap it for 33 and send on 2; the ultimate IP destination does not become a label.' },
  { id: 'ch6-q20', prompt: 'Ten hosts in one rack each offer 10 Gb/s off-rack, through two 25 Gb/s uplinks. With ideal balancing, what bounds their aggregate outbound traffic?', choices: ['50 Gb/s', '100 Gb/s', '25 Gb/s', '5 Gb/s'], answer: 0, explanation: 'Demand is 100 Gb/s, but the uplinks total 50 Gb/s. A redundant path does not create capacity beyond that sum.' },
  { id: 'ch6-q21', prompt: 'A new DHCP-configured client knows its gateway and remote DNS resolver IPs. Its ARP cache is empty. Which destinations belong on the first frame carrying the DNS query?', choices: ['MAC resolver, IP resolver', 'MAC gateway, IP gateway', 'MAC gateway, IP resolver', 'Broadcast MAC, IP web server'], answer: 2, explanation: 'The frame addresses the neighbor on this LAN; the encapsulated IP packet addresses the DNS resolver.' },
  { id: 'ch6-q22', prompt: 'A wired client has a lease, a cached gateway MAC, and a fresh DNS answer for an off-subnet site. No TCP connection exists. For plain HTTP over TCP, what must it send next?', choices: ['DHCP Discover', 'TCP SYN toward the web server', 'ARP for the remote web server', 'HTTP response to the resolver'], answer: 1, explanation: 'With address configuration and resolution already satisfied, the remaining prerequisite is opening the TCP connection.' },
]

export const chapter6Worksheets: NetworkWorksheet[] = [
  { id: 'ch6-parity-grid', title: 'Locate a flipped bit', prompt: 'A 2-row, 3-column block uses even parity. The received data rows are 101 and 001; the intact row parity bits are 0,0 and column parity bits are 1,1,0. Exactly one data bit flipped. Number rows and columns starting at 1.', fields: [
    { label: 'Failing row', answers: ['2'], hint: 'Add each data row’s ones to its parity bit.', explanation: 'Row 1 has two ones and passes. Row 2 has one and fails.' },
    { label: 'Failing column', answers: ['2'], hint: 'In each column include the corresponding transmitted column parity bit.', explanation: 'Column 2 has 0+0+1, which is odd. Columns 1 and 3 pass.' },
    { label: 'Corrected second row (three bits)', answers: ['011'], hint: 'Flip the bit at the intersection, including leading zeros in the result.', explanation: '001 becomes 011, restoring even parity in both checks.' },
  ] },
  { id: 'ch6-crc-division', title: 'Build a codeword and test a received copy', prompt: 'Data D=1011 and generator G=1101. Use XOR division, keep each remainder three bits wide, and enter bit strings without spaces. On the link the final transmitted bit flips.', fields: [
    { label: 'Padded dividend', answers: ['1011000'], hint: 'A four-bit generator has degree three.', explanation: 'Append three zeros to the original data.' },
    { label: 'Sender remainder', answers: ['100'], hint: 'Align G’s leading 1 with the current leading 1; XOR instead of subtracting with borrow.', explanation: '1011000 XOR 1101000 = 0110000; XOR 0110100 = 0000100. The low three bits are 100.' },
    { label: 'Transmitted codeword', answers: ['1011100'], hint: 'Append the check bits to the original data.', explanation: '1011 followed by 100 gives 1011100, divisible by 1101.' },
    { label: 'Remainder on the corrupted received word', answers: ['001'], hint: 'Divide 1011101 directly without padding it.', explanation: 'The transmitted codeword has remainder zero. The last-bit change adds an error polynomial of 1; the new remainder is 001.' },
  ] },
  { id: 'ch6-contention-trace', title: 'Compare two ALOHA timelines', prompt: 'Five stations each offer one unit-length frame, numbered by arrival: 0.2, 1.4, 2.1, 2.3, 4.6. No retries. Pure ALOHA starts immediately; slotted ALOHA starts at the next integer boundary. Touching endpoints do not collide. List successful frame numbers in ascending order, separated by spaces.', fields: [
    { label: 'Successes with pure ALOHA', answers: ['1 5', '1,5', '1, 5'], hint: 'Draw [arrival, arrival+1) for every frame.', explanation: 'Frames 2, 3 and 4 overlap. Frame 1 ends at 1.2 before frame 2 starts, and frame 5 starts after frame 4 ends.' },
    { label: 'Successes with slotted ALOHA', answers: ['1 2 5', '1,2,5', '1, 2, 5'], hint: 'The five first transmissions start in slots 1, 2, 3, 3 and 5.', explanation: 'Only slot 3 has competing senders. Stations 1, 2 and 5 each transmit alone.' },
  ] },
  { id: 'ch6-csma-window', title: 'Predict when carrier sense helps', prompt: 'A, B and C share a half-duplex link; every pair has a 0.2 ms propagation delay. A attempts at 0 ms, B at 0.1 ms, C at 0.7 ms. A full frame takes 1 ms. No retries. For CD, abort immediately on hearing another transmission and ignore jam duration. Use ms for numeric fields.', fields: [
    { label: 'Time B first hears A (ms)', answers: ['0.2', '.2'], hint: 'A’s first bit travels for one propagation interval.', explanation: '0 + 0.2 = 0.2 ms. This is after B starts, so both A and B transmit.' },
    { label: 'Without CD, does C sense idle or busy at 0.7?', answers: ['busy'], hint: 'Without detection A and B transmit for a full millisecond.', explanation: 'C hears A on [0.2,1.2) and B on [0.3,1.3). It defers.' },
    { label: 'With CD, last time A’s signal reaches C (ms)', answers: ['0.5', '.5'], hint: 'A hears B at 0.1+0.2, aborts, and its last bit must still travel to C.', explanation: '0.1 + 0.2 + 0.2 = 0.5 ms. B’s last bit reaches C even earlier, at 0.4.' },
    { label: 'With CD, does C sense idle or busy at 0.7?', answers: ['idle'], hint: 'Compare 0.7 to when the last bit from each aborted sender reaches C.', explanation: 'The channel at C has been clear since 0.5 ms. Its attempted transmission can succeed.' },
  ] },
  { id: 'ch6-vlan-trace', title: 'Trace an unknown unicast and reply', prompt: 'One switch: access ports 1(A) and 2(B) are VLAN 10; port 3(C) is VLAN 20. Port 4 is a tagged trunk allowing both VLANs. Initially the MAC table is empty. A sends to B, then B replies to A. List egress port numbers in ascending order.', fields: [
    { label: 'Egress ports for A’s first frame', answers: ['2 4', '2,4', '2, 4'], hint: 'Flood to other ports carrying VLAN 10 only.', explanation: 'The access copy goes to port 2 and the tagged trunk copy to port 4. Exclude the ingress and VLAN 20.' },
    { label: 'VLAN ID on the trunk copy', answers: ['10'], hint: 'Trunking preserves the source access VLAN.', explanation: 'The tag identifies VLAN 10 at the receiving switch.' },
    { label: 'Egress port for B’s reply', answers: ['1'], hint: 'The first frame taught the switch the location of A.', explanation: 'The switch learns B on 2, then unicasts to A on 1. The reply need not cross the trunk.' },
  ] },
  { id: 'ch6-label-path', title: 'Follow MPLS through three routers', prompt: 'For destination P, ingress R1 pushes label 12 and uses interface 2. R2 has rows “12 → 7 on interface 1” and “7 → 19 on interface 3”. R3 pops label 7. Report labels and interface numbers in decimal.', fields: [
    { label: 'Label arriving at R2', answers: ['12'], hint: 'Start with the ingress operation.', explanation: 'R1 pushes 12. Label 7 appears only after the next lookup.' },
    { label: 'R2 outgoing interface', answers: ['1'], hint: 'Index the table by the incoming label.', explanation: 'Only the row for incoming 12 applies. Do not look up the result again at R2.' },
    { label: 'Label arriving at R3', answers: ['7'], hint: 'What did R2 swap into the header?', explanation: 'R2 sends label 7. R3 pops it; the encapsulated datagram still addresses P.' },
  ] },
  { id: 'ch6-first-web-frame', title: 'Identify four addresses on a first-hop frame', prompt: 'Host 192.0.2.10 (MAC A) has a /24 lease. Gateway 192.0.2.1 has LAN MAC G. DNS resolver 198.51.100.53 and web server 203.0.113.80 are off-link. Start with empty ARP/DNS caches and no NAT. Use the letter names for MAC addresses.', fields: [
    { label: 'IP looked up by the first ARP query', answers: ['192.0.2.1'], hint: 'ARP only resolves an on-link neighbor.', explanation: 'The default route points to the gateway, so A resolves its LAN interface.' },
    { label: 'First DNS-bearing frame: destination MAC', answers: ['G'], hint: 'Who receives it on the first Ethernet link?', explanation: 'The frame goes to G, which can forward the enclosed datagram.' },
    { label: 'First DNS-bearing frame: destination IP', answers: ['198.51.100.53'], hint: 'Who answers the name query?', explanation: 'The IP destination is the resolver, not the gateway or web server.' },
    { label: 'Subsequent TCP SYN: destination IP', answers: ['203.0.113.80'], hint: 'The DNS response supplies the endpoint for TCP.', explanation: 'The SYN now targets the web server. The first-hop MAC can still be G.' },
  ] },
]
