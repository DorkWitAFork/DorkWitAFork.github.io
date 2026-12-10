import type { ReactNode } from 'react'
import { dijkstraTrace, lectureGraph } from '../lib/routingAlgorithms'
import { worksheetField as field, type NetworkWorksheet, type WorksheetField } from './networkWorksheets'

export type FinalStudyTopic = {
  page: number
  reviewSlides: string
  chapters: number[]
  title: string
  overview: string
  model: ReactNode
  method: string[]
  example: {
    prompt: string
    steps: string[]
    graphSource?: string
    table?: { caption: string; columns: string[]; rows: string[][] }
  }
  quickCheck: [question: string, answer: string]
  drills: NetworkWorksheet[]
}

// The codes align original practice variants with the references in the instructor’s PDF.
const drill = (code: string, title: string, prompt: string, fields: WorksheetField[]): NetworkWorksheet => ({
  id: code, title: `${code} · ${title}`, prompt, fields,
})
export const finalStudyTopics: FinalStudyTopic[] = [
  {
    page: 1, reviewSlides: '3–5', chapters: [3], title: 'TCP congestion control',
    overview: 'A laptop can have plenty of receive-buffer space while its download is stuck behind a busy link. Identify which limit matters before predicting the next TCP window.',
    model: <>In-flight limit = min(cwnd, rwnd). Window-limited rate ≈ usable window in bytes / RTT in seconds.</>,
    method: [
      'rwnd is the receiver’s limit; cwnd is the sender’s congestion limit for the network. Measure both in the same units. Subtract bytes already outstanding from the smaller limit. If nothing is left, the sender cannot add new bytes yet.',
      'Read each point at the start of its round. With one ACK per segment, slow start adds about one MSS per new ACK, roughly doubling cwnd per RTT. At the threshold, switch to congestion avoidance: about one MSS per RTT.',
      'In the guide’s Reno model, halve the pre-loss window for the new threshold. Timeout restarts at one MSS. After three duplicate ACKs, distinguish temporary fast recovery from the window after the ACK that completes recovery.',
    ],
    example: {
      prompt: 'Start at 1 MSS (maximum segment size) with threshold 8. There is no loss until the end of round 8. What windows follow a timeout? How would the window after a completed Reno fast recovery differ?',
      table: { caption: 'Window at the start of a round (MSS)', columns: ['Rounds', 'cwnd', 'Reason'], rows: [
        ['1–4', '1, 2, 4, 8', 'Slow start reaches the threshold.'], ['5–8', '9, 10, 11, 12', 'One more MSS per loss-free RTT.'],
        ['9–11 after timeout', '1, 2, 4', 'New threshold is 12/2 = 6.'], ['After Reno recovery instead', '6, then 7', 'Resume additive growth at the threshold.'],
      ] },
      steps: ['TIMEOUT: use 12, the window in use when the loss occurs, to calculate the threshold. Do not halve the old threshold of 8.', 'DUPLICATE ACKs: once recovery finishes, cwnd is 6 MSS. An answer describing the temporarily inflated window during recovery answers a different question.'],
    },
    quickCheck: ['Why can RTT rise while goodput stays flat? How do other transports respond?', 'A full bottleneck cannot transmit faster just because its queue grows. Retransmissions consume capacity without delivering new application bytes; a late drop also wastes earlier hops. R/N is an ideal share for N comparable flows, not a guarantee. ECN marks congestion for the receiver to echo. CUBIC grows slowly near the previous loss window; BBR estimates bandwidth and minimum RTT. QUIC supplies reliable streams, security and congestion control over UDP: loss on one stream need not block delivery on other streams, but they still share the connection’s congestion limit.'],
    drills: [drill('TCP-1', 'Continue a loss trace', 'Start at 1 MSS, threshold 4. Switch to additive growth as soon as cwnd reaches 4. Loss occurs at the end of round 7. In the rate question only, use a 1,200-byte MSS, rwnd = 6,000 bytes, RTT = 50 ms and enough data to send.', [
      field('Round 7 starting window (MSS)', 8, 'Write the starting windows for all seven rounds.', '1, 2, 4, 5, 6, 7, 8. Add one per round after reaching 4.'),
      field('New threshold after the loss (MSS)', 4, 'Halve the window in use when loss occurs.', '8/2 = 4 MSS.'),
      field('Next three round starts after timeout (space-separated)', ['1 2 4', '1, 2, 4', '1,2,4'], 'A timeout returns to one MSS before slow start.', 'Start at 1, double to 2, then to 4. The following round would start at 5.'),
      field('Window just after Reno fast recovery instead (MSS)', 4, 'The first new ACK completing recovery ends temporary inflation.', 'Reno returns to the new threshold, 4 MSS, and then grows additively.'),
      field('Round 7 window-limited rate (bytes/s)', 120000, 'Compare 8 × 1,200 with the receiver window; convert 50 ms to seconds.', 'min(9,600, 6,000)/0.050 = 120,000 bytes/s. Here the receiver binds.'),
    ])],
  },
  {
    page: 2, reviewSlides: '6–11', chapters: [4], title: 'IPv4 subnetting and longest-prefix forwarding',
    overview: 'A school needs addresses for three LANs. Size and align each block first. Later, when a packet arrives, the router answers a different question: which matching route is most specific?',
    model: <>Smallest h with 2<sup>h</sup> − 2 ≥ required interfaces. Prefix length = 32 − h.</>,
    method: [
      'Count the gateway once if the problem says the requirement includes it. Reserve the network and broadcast addresses on an ordinary broadcast LAN. Allocate the largest block first when asked to pack from the lowest address.',
      'A /26 has 64 total addresses and must start on a multiple of 64 in the last octet of a /24. Its last address is start + 63; usable addresses run from start + 1 through last − 1. First usable is a gateway convention in this problem, not an IP rule.',
      'Check containment before comparing prefix lengths. A /23 wins against a /20 only if both actually match the destination. For an on-link printer, the host sends directly; for an off-link server, the first Ethernet frame goes to the gateway’s MAC.',
    ],
    example: {
      prompt: 'Pack the left (58 interfaces), right (26) and bottom (12) LANs into 192.0.2.0/24, largest first. Each count includes its gateway. Give the gateway the first usable address and a host the second. Separately, Fly-By-Night advertises 200.23.16.0/20 and ISPs-R-Us advertises 200.23.18.0/23. Where do 200.23.19.77 and 200.23.27.77 go? Give both ends of the /23.',
      table: { caption: 'Address plan (mask column gives the full subnet mask)', columns: ['Need', 'Network', 'Mask', 'Usable', 'Broadcast', 'Gateway / host'], rows: [
        ['58', '.0/26', '255.255.255.192', '.1–.62', '.63', '.1 / .2'], ['26', '.64/27', '255.255.255.224', '.65–.94', '.95', '.65 / .66'], ['12', '.96/28', '255.255.255.240', '.97–.110', '.111', '.97 / .98'],
      ] },
      steps: ['A /27 has only 30 usable addresses, so the left LAN needs /26. The right and bottom LANs start at .64 and .96, aligned to their block sizes of 32 and 16. The abbreviated addresses in the table start with 192.0.2.', 'The /20 covers third octets 16–31. The /23 runs from 200.23.18.0 through 200.23.19.255, including all 512 addresses. Both prefixes match 200.23.19.77, so the longer /23 sends it to ISPs-R-Us. Only the /20 matches 200.23.27.77; it goes to Fly-By-Night.'],
    },
    quickCheck: ['Once the output interface is chosen, which queued packet goes next?', 'FIFO serves arrival order; strict priority selects the highest nonempty class; round robin rotates among nonempty classes. With all classes backlogged, ideal weighted fair queuing gives each class R × its weight / sum of weights. On a 12 Mb/s output with weights 1, 2 and 3, the weight-2 class gets 12×2/6 = 4 Mb/s.'],
    drills: [
      drill('SUB-1', 'Pack a fresh /24', 'Use 198.51.100.0/24. In decreasing order, LANs A, B and C need 94, 36 and 15 usable addresses including gateways. Start at the lowest aligned address. Gateway = first usable; example host = second usable. Use full addresses.', [
        field('A network/prefix', '198.51.100.0/25', 'A /26 holds 62 usable addresses.', 'A /25 holds 126 usable addresses and spans .0–.127.'),
        field('B network/prefix', '198.51.100.128/26', 'Round 36+2 up to the next power of two.', 'B needs 64 addresses and begins at .128; its broadcast is .191.'),
        field('C network/prefix', '198.51.100.192/27', 'Can a 16-address block hold 15 usable interfaces?', 'No: /28 has only 14 usable. A /27 at .192 spans .192–.223.'),
        field('C broadcast address', '198.51.100.223', 'Add block size minus one to the network address.', '.192 + 31 = .223. The usable range ends at .222.'),
        field('C example host IP', '198.51.100.194', 'Skip the network ID and the assigned gateway.', 'The gateway is .193; the next usable address is .194.'),
      ]),
      drill('SUB-2', 'Find the winning interface', 'Table: 198.51.100.0/24 → interface 2; 198.51.100.160/27 → interface 5; default → interface 1. Give the interface number for each packet.', [
        field('Destination 198.51.100.186', 5, 'A /27 at .160 ends at .191.', 'Both specific entries match; /27 has three more matching prefix bits.'),
        field('Destination 198.51.100.200', 2, 'Check the /27 boundary before comparing lengths.', '.200 is outside .160–.191 but inside the /24.'),
        field('Destination 198.51.101.186', 1, 'Check the third octet.', 'Neither specific prefix matches; the default is the only match.'),
      ]),
    ],
  },
  {
    page: 3, reviewSlides: '12–14', chapters: [4], title: 'NAT: trace the request and the reply',
    overview: 'Two laptops can both use local port 4100 to visit the same server. To the server, they appear under the same public IP. The translated port lets the NAT tell the returning connections apart.',
    model: <>For one transport protocol, write source IP:port → destination IP:port at each observation point.</>,
    method: [
      'Label the observation “LAN before NAT” or “WAN after NAT” before copying any fields. An outgoing request changes its source pair. Its server address and service port stay fixed.',
      'Reverse the direction for the reply. Look up the public destination port in the active mapping, then restore the corresponding private destination. The NAT’s own LAN interface is not the private laptop.',
      'DHCP can supply an address, mask, gateway and DNS resolver. At the router, the input port looks up the output, the switching fabric transfers the datagram and the output queues it if necessary. A valid NAT entry does not guarantee arrival or a particular delay.',
    ],
    example: {
      prompt: 'Laptop A is 10.0.0.1; B is 10.0.0.2. Both use TCP port 4100 to 203.0.113.9:443. Public IP 138.76.29.7 maps A to 61001 and B to 61002. Trace A’s request, then a separate reply for B.',
      table: { caption: 'What an observer sees on each side', columns: ['Where', 'Source', 'Destination'], rows: [
        ['A request, LAN', '10.0.0.1:4100', '203.0.113.9:443'], ['A request, WAN', '138.76.29.7:61001', '203.0.113.9:443'],
        ['B reply, WAN', '203.0.113.9:443', '138.76.29.7:61002'], ['B reply, LAN', '203.0.113.9:443', '10.0.0.2:4100'],
      ] },
      steps: ['Read rows one and two across the boundary. Only the client’s source pair changes. Rows three and four are a different TCP flow: public port 61002 identifies B.', 'If the NAT assigned both flows the same public port, both public four-tuples to this same server and service would be identical. The reply would no longer distinguish the laptops.'],
    },
    quickCheck: ['Can knowing the public IP alone deliver a new inbound connection to a laptop?', 'No. In this model the public IP identifies the NAT. An active mapping or an explicit port-forwarding rule must identify the private destination.'],
    drills: [
      drill('NAT-1', 'Trace a web request', 'Laptop 10.1.0.8:5200 connects by TCP to 203.0.113.44:443. The translator maps its source to 192.0.2.6:62008. Enter each endpoint as IP:port.', [
        field('LAN request source', '10.1.0.8:5200', 'The request has not reached the NAT yet.', 'The first observer sees the laptop’s own interface and chosen source port.'),
        field('WAN request source', '192.0.2.6:62008', 'Which pair will the server use to reply?', 'The public mapping replaces the private source pair.'),
        field('WAN request destination', '203.0.113.44:443', 'This is outgoing source translation.', 'The remote server and its TCP service port stay unchanged.'),
      ]),
      drill('NAT-2', 'Trace the other laptop’s reply', 'Keep the same public IP and server. Laptop 10.1.0.9:5200 maps to public TCP port 62009. A reply arrives for that port. Enter IP:port pairs.', [
        field('WAN reply destination', '192.0.2.6:62009', 'The server never saw a private address.', 'It replies to the public pair for the second connection.'),
        field('LAN reply source', '203.0.113.44:443', 'Who sent the reply?', 'Destination translation does not change the server source pair.'),
        field('LAN reply destination', '10.1.0.9:5200', 'Select by the incoming public port, not the shared private port.', '62009 maps to .9:5200; 62008 would have selected .8:5200.'),
      ]),
    ],
  },
  {
    page: 4, reviewSlides: '15–17', chapters: [4], title: 'IPv6 addresses, headers and tunnels',
    overview: 'An IPv6 packet can cross an IPv4-only part of the path without changing its IPv6 endpoints. First read the address correctly, then draw the inner and outer headers separately.',
    model: <>8 groups × 16 bits = 128 address bits. A /64 fixes the first 4 expanded groups.</>,
    method: [
      'To expand, fill the single :: with enough zero groups to reach eight. To compress canonically, remove leading zeros within each group and replace the longest run of at least two zero groups with ::. If tied, choose the first run.',
      'The IPv6 base header is 40 bytes. Next Header identifies the next extension or upper-layer protocol. Each forwarding IPv6 router decreases Hop Limit; if the result is zero it drops the packet. There is no base-header checksum. Only the IPv6 source may fragment its packet, using a Fragment extension header.',
      'Dual stack means an endpoint supports both IP versions. For a tunnel, the entry adds an IPv4 header and the exit removes it. Interior IPv4 routers decrement the outer TTL, not the inner IPv6 Hop Limit.',
    ],
    example: {
      prompt: 'A’s address is 2001:0db8:0001:0000:0000:0000:0000:000a/64; F is 2001:db8:2::f. B (192.0.2.10) tunnels A’s datagram to E (198.51.100.20) across IPv4 routers C and D. Which address pairs appear on C→D and E→F? Which lifetime field does C change?',
      table: { caption: 'One datagram at three links', columns: ['Link', 'Header used for forwarding', 'IPv6 source → destination'], rows: [
        ['A to B', 'IPv6', '2001:db8:1::a → 2001:db8:2::f'], ['Inside B–E tunnel', 'IPv4: 192.0.2.10 → 198.51.100.20', '2001:db8:1::a → 2001:db8:2::f'], ['E to F', 'IPv6', '2001:db8:1::a → 2001:db8:2::f'],
      ] },
      steps: ['Remove leading zeros, then compress four consecutive zero groups: 2001:db8:1::a. Zero the last four expanded groups for the network prefix: 2001:db8:1::/64.', 'C forwards toward E and decreases the outer IPv4 TTL. The inner IPv6 Hop Limit stays unchanged at C. E removes the IPv4 header; the IPv6 destination on its output link is still F.'],
    },
    quickCheck: ['Does /64 make this a 64-bit address?', 'No. The address is still 128 bits. The slash tells you how many leading bits must match the network prefix.'],
    drills: [
      drill('IP6-1', 'Compress an address with a tie', 'Use canonical compressed notation for 2001:0db8:0000:0000:0007:0000:0000:0009. Then find its /64 network prefix.', [
        field('Canonical host address', '2001:db8::7:0:0:9', 'There are two equally long zero runs. Compress the first.', 'The third and fourth groups become ::. Write each remaining all-zero group as 0.'),
        field('Canonical network/prefix', '2001:db8::/64', 'Keep the first four expanded groups; zero the rest.', 'The network expands to 2001:db8:0:0:0:0:0:0/64.'),
      ]),
      drill('IP6-2', 'Read the headers at an interior router', 'IPv6 2001:db8:7::2 sends to 2001:db8:8::8. The IPv4 tunnel runs from 192.0.2.7 to 198.51.100.18. A middle IPv4 router sees outer TTL 48 and inner Hop Limit 31. Give addresses as shown and numeric hop counts.', [
        field('Destination used by the middle router', '198.51.100.18', 'Which header can an IPv4-only router forward?', 'Its lookup uses the IPv4 address of the tunnel exit.'),
        field('Outer TTL just after that router forwards', 47, 'Update only the outer header here.', '48 − 1 = 47.'),
        field('Inner Hop Limit on that same link', 31, 'The whole IPv6 datagram is payload to this router.', 'The interior IPv4 forwarding step did not change the inner Hop Limit.'),
        field('Destination IP after decapsulation', '2001:db8:8::8', 'Discard the wrapper, not the inner endpoints.', 'The ultimate IPv6 destination remains 2001:db8:8::8.'),
      ]),
    ],
  },
  {
    page: 5, reviewSlides: '18–20', chapters: [4, 5], title: 'SDN: match, priority and action',
    overview: 'A switch can send packets for the same host in different directions, or discard one of them. The input port and the packet header together decide which rules match.',
    model: <>Match every specified field. Of the matching rows, choose the highest stated priority. Apply that row’s action once.</>,
    method: [
      'Draw the input link first. An ingress port identifies a physical or logical switch interface, not a TCP service port. A wildcard imposes no restriction on its field.',
      'Read the configured table-miss action. A miss can send a Packet-In to the controller; that is not an instruction to flood or select a data output. Other policies can configure a different default.',
      'An application expresses policy through the northbound interface. The controller maintains network state and installs rules southbound, for example with OpenFlow. The switch handles matching packets locally. One logical controller can run on several machines.',
    ],
    example: {
      prompt: 'At s2, priority 30 drops packets for h4 arriving on port 2. Priority 10 sends packets for h4 out port 4 to h4. Priority 0 sends any packet to the controller. A arrives on port 2 from h1 for h4, B on port 1 from h6 for h4, and C on port 2 from h1 for h3. Give the winning priority and action for each.',
      table: { caption: 'Compare matches before taking an action', columns: ['Arrival', 'Matching priorities', 'Decision'], rows: [
        ['Port 2, destination h4', '30, 10, 0', 'Drop'], ['Port 1, destination h4', '10, 0', 'Output 4'], ['Port 2, destination h3', '0', 'Controller only'],
      ] },
      steps: ['For the first packet, matching the destination alone is insufficient: the more highly ranked drop rule also matches its ingress.', 'The last packet does not match either h4 rule, so s2 reports it to the controller. It has not forwarded that packet to h3 yet.'],
    },
    quickCheck: ['Does a report from a switch use the northbound interface because it is travelling “up”?', 'No. The names identify which systems communicate. Both switch reports and rule installation use the controller’s southbound interface.'],
    drills: [
      drill('SDN-1', 'Evaluate overlapping rows', 'Rules: priority 40: ingress 3 AND destination P → drop; priority 20: destination P → output 6; default → controller. Enter drop, 6, or controller.', [
        field('Ingress 3, destination P', 'drop', 'List both specific matches.', 'Priority 40 wins over priority 20.'),
        field('Ingress 2, destination P', ['6', 'output 6'], 'Does the ingress condition in the drop rule match?', 'Only the lower-priority specific rule matches, so use port 6.'),
        field('Ingress 3, destination Q', 'controller', 'Does either specific rule match Q?', 'The miss action reports the packet; no output port is selected.'),
      ]),
      drill('SDN-2', 'Complete an exception rule', 'A switch normally forwards packets for host P out port 4 at priority 10. The application requests: drop only packets for P from ingress 5. Choose priority 5 or 20 for the exception, and name the interfaces involved.', [
        field('Exception priority', 20, 'The more specific pattern does not automatically win.', 'Use 20 and match both ingress 5 and destination P. A priority of 5 would lose to 10.'),
        field('Application asks controller for the policy', 'northbound', 'Which side has the application?', 'The application consumes a northbound controller service.'),
        field('Controller sends the resulting entry to the switch', 'southbound', 'Which side has the forwarding device?', 'The controller installs the rule southbound; future matches are local.'),
      ]),
    ],
  },
  {
    page: 6, reviewSlides: '21–23', chapters: [5], title: 'Link state: run Dijkstra and recover a first hop',
    overview: 'Write one row after each settled router. Seeing the destination in a row is not enough to stop: a cheaper route can still appear before it is settled.',
    model: <>Relax unsettled k through j: D(k) ← min(D(k), D(j) + c(j,k)). Update p(k) only on improvement.</>,
    method: [
      'Start with the source settled, its distance zero. Direct neighbors get their link costs and the source as predecessor. All other estimates start at infinity.',
      'Settle the smallest finite unsettled estimate, breaking ties alphabetically in these exercises. Relax its unsettled neighbors. Keep the old predecessor on equal cost.',
      'Once the destination settles, read predecessors backward and reverse the chain. The predecessor is just before the destination; the first hop is just after the source.',
    ],
    example: {
      prompt: 'Start at z in the graph below. Work until v is settled. Use alphabetical order for tied distances and keep the existing predecessor on an equal cost. Which router is immediately before v, and which is immediately after z?',
      graphSource: 'z',
      table: { caption: 'D, predecessor after each relaxation; — = settled', columns: ['Settled in order', 'v', 'w', 'x', 'y', 'u'], rows: dijkstraTrace(lectureGraph, 'z').map(step => [step.settled.join(' '), ...['v', 'w', 'x', 'y', 'u'].map(n => step.settled.includes(n) ? '—' : step.predecessors[n] ? `${step.distances[n]}, ${step.predecessors[n]}` : '∞')]) },
      steps: ['After y settles, w and x each cost 3. Choose w first; v becomes reachable for 6. Later x improves it to 5. Backtrack v, x, y, z: the path is z → y → x → v, cost 2+1+2=5. Predecessor: x. First hop: y.', 'For an ECMP variation, change x–v to 4. From y, y→w→v and y→x→u→v now both cost 4. Equal-cost multipath can use either first hop, commonly selecting per flow. These are different network routes, not radio echoes.'],
    },
    quickCheck: ['If OSPF routers agree on a link-state database, must their next-hop tables agree?', 'No. Each runs shortest paths from itself. For an external prefix BGP selects an eligible route according to policy; an internal cost to the exit can break a remaining tie.'],
    drills: [
      drill('LS-1', 'Finish a shortest-path table', 'Undirected edges: S–A 2, S–B 5, A–B 1, A–T 6, B–T 2. Start at S. Stop when T settles. Enter router names as single letters.', [
        field('First finite estimate for T', 8, 'A is settled before B.', 'Via A, the first candidate for T is 2+6=8. In that same row B improves to 3.'),
        field('Settled distance to T', 5, 'Reconsider T after settling B.', 'The route S→A→B→T costs 2+1+2=5.'),
        field('Predecessor of T', 'B', 'Read the last link on the path toward T.', 'B immediately precedes T.'),
        field('First hop from S to T', 'A', 'Read the path in the forward direction.', 'A is S’s neighbor on the chosen path.'),
      ]),
      drill('LS-2', 'Find both equal-cost exits', 'Undirected edges: S–A 2, A–T 3, S–B 1, B–T 4. There are no other edges. Use the alphabetical settle rule and keep the existing predecessor when a relaxation ties.', [
        field('Least cost from S to T', 5, 'Add each pair of links.', 'Both 2+3 and 1+4 equal 5.'),
        field('Predecessor of T in this single-tree trace', 'B', 'Which neighbor gets settled first?', 'B is settled at cost 1 and first gives T cost 5. A later ties but does not replace B.'),
        field('Eligible ECMP first hops (alphabetical, space-separated)', ['A B', 'A, B', 'A,B'], 'The trace stores one predecessor; ECMP can retain tied paths.', 'A and B begin distinct paths of cost 5.'),
      ]),
    ],
  },
  {
    page: 7, reviewSlides: '24–26', chapters: [5], title: 'Distance vector: use the previous round',
    overview: 'A neighbor can tell you its cost to the destination. You still have to pay for the link to that neighbor. When the updates happen together, a new estimate needs another round to reach you.',
    model: <>D<sub>x</sub>(t) = min over neighbors v of [c(x,v) + D<sub>v</sub>(t)].</>,
    method: [
      'Round 0: each router has cost zero to itself, direct-link costs to neighbors and infinity elsewhere. A missing path is infinity, not zero.',
      'For each neighbor, add your direct link cost to its last advertised estimate. The smallest complete candidate gives the new cost; the neighbor giving it is the next hop.',
      'For a synchronous worksheet, do all of round k from the completed round k−1 snapshot. In an actual asynchronous exchange, a cost increase can leave two neighbors relying on each other’s stale estimates. This can form a loop and count upward toward infinity.',
    ],
    example: {
      prompt: 'a reaches b directly for 8 or can send to d for 1. d has links of cost 1 to a, e and g; e has a direct link of cost 1 to b. g initially has no estimate to b. When will a stop using the direct link?',
      table: { caption: 'Each calculation reads the preceding round', columns: ['Router, round', 'Candidates to b', 'Chosen hop / cost'], rows: [
        ['a, 1', 'via b: 8+0; via d: 1+∞', 'b / 8'], ['d, 1', 'via a: 1+8; via e: 1+1; via g: 1+∞', 'e / 2'], ['a, 2', 'via b: 8+0; via d: 1+2', 'd / 3'],
      ] },
      steps: ['d first learns the cost of 2 at the end of round 1. In round 2, a uses it and switches to d. Reading the links reconstructs a→d→e→b; a basic DV advertisement contained a cost, not that list of routers.', 'Contrast with link state: an OSPF router floods link information and computes locally using its area map. BGP carries AS paths and enforces policy. eBGP exchanges routes across autonomous systems and iBGP distributes them within one.'],
    },
    quickCheck: ['Which tool explains a traceroute hop, reads a counter, or changes configuration?', 'An expired TTL typically elicits ICMP Time Exceeded, which traceroute can use to identify a hop. SNMP can read interface counters. NETCONF can change configuration represented by a YANG model. These diagnostics and management tasks are distinct from computing a shortest path.'],
    drills: [
      drill('DV-1', 'Update from two neighbors', 'To reach T, X can use A (direct link 5, advertisement 2) or B (direct link 1, advertisement 4). These are the only candidates.', [
        field('Total through A', 7, 'Pay for reaching A first.', '5 + 2 = 7.'),
        field('Total through B', 5, 'The advertisement is only the remaining cost.', '1 + 4 = 5.'),
        field('Next hop chosen by X', 'B', 'Compare the totals rather than 2 and 4.', '5 < 7, so X sends to B.'),
      ]),
      drill('DV-2', 'Propagate an improvement', 'Undirected links: A–T 9, A–B 2, B–C 1, C–T 2. At round 0 know only self and direct neighbors. Use synchronous snapshots.', [
        field('B’s estimate to T after round 1', 3, 'Compare going through C with going through A.', 'min(1+2, 2+9) = 3 via C.'),
        field('A’s estimate to T after round 1', 9, 'Which estimate from B was available at the start?', 'B had infinity at round 0, so A keeps its direct cost 9.'),
        field('A’s estimate to T after round 2', 5, 'Now B can advertise its improved round-1 distance.', '2 + 3 = 5 via B. A learns a three-link route only after the second exchange.'),
      ]),
    ],
  },
  {
    page: 8, reviewSlides: '27–29', chapters: [6], title: 'Error detection: parity, checksums and CRC',
    overview: 'When a frame reaches a switch, its check field travels with the data. A failed check is evidence of corruption; most checks do not say which bit to repair.',
    model: <>For a generator of r+1 bits, divide data × 2<sup>r</sup> by the generator using XOR. Append the r-bit remainder to the original data.</>,
    method: [
      'Even parity detects an odd number of changed bits; an even number can pass. With intact check bits and exactly one changed data bit, a failed row and column in a two-dimensional parity grid locate their intersection.',
      'The Internet checksum uses one’s-complement addition with end-around carry. In CRC long division there are no carries: matching bits XOR to 0; different bits XOR to 1.',
      'At the sender pad with r zeros. Use a window the width of the generator. If its left bit is 0 use an all-zero mask; otherwise use the generator. Drop the left XOR bit and bring down the next unread bit. At the receiver divide the received codeword without padding.',
    ],
    example: {
      prompt: 'Send 100110 with generator 1011. Divide 100110000 one four-bit window at a time. What check bits and nine-bit frame do you send? If only the final bit flips, what remainder does the receiver get?',
      table: { caption: 'CRC division, including the leading zeros', columns: ['Window', 'Mask', 'XOR result', 'Next bit'], rows: [
        ['1001', '1011', '0010', '1'], ['0101', '0000', '0101', '0'], ['1010', '1011', '0001', '0'], ['0010', '0000', '0010', '0'], ['0100', '0000', '0100', '0'], ['1000', '1011', '0011', '—'],
      ] },
      steps: ['Use the low three bits of the last result: 011. The transmitted word is 100110011, not the padded dividend followed by another three bits.', 'At the receiver the intact word gives 000. If only its last bit flips, divide 100110010 instead. The final window is 1010; XOR 1011 gives 0001. The three-bit remainder is 001: reject the frame.'],
    },
    quickCheck: ['What if a damaged frame gives a zero remainder?', 'An error pattern divisible by the generator can pass undetected. A degree-r generator ending in 1 detects all bursts spanning at most r bits. A nonzero remainder detects an error but does not locate the bit to correct.'],
    drills: [drill('CRC-1', 'Fill a CRC and check a damaged copy', 'Data = 10101; generator = 1101. Enter uninterrupted bit strings. The receiver sees a copy with only the last transmitted bit inverted. Keep all three remainder bits, including leading zeros.', [
      field('Padded sender dividend', '10101000', 'Generator length minus one gives the number of placeholder zeros.', 'Four generator bits mean three check bits: append 000.'),
      field('Three check bits', '111', 'Align the leading 1 of 1101 with each remaining leading 1.', '10101000 XOR 11010000 = 01111000; XOR 01101000 = 00010000; XOR 00011010 = 00001010; XOR 00001101 = 00000111.'),
      field('Transmitted codeword', '10101111', 'Put the check bits after the original five data bits.', '10101 followed by 111 gives 10101111.'),
      field('Remainder of the damaged copy', '001', 'Divide 10101110 as received. Do not give the receiver three new zeros.', 'The intact codeword divides exactly. Flipping the low bit changes the remainder by 1, written as 001.'),
    ])],
  },
  {
    page: 9, reviewSlides: '30–32', chapters: [6], title: 'ALOHA: read the trace, then choose a model',
    overview: 'A slot with three attempts does not deliver three frames. Count attempts to find the offered load, and count slots with exactly one attempt to find observed throughput.',
    model: <>Finite slotted: P(one success) = Np(1−p)<sup>N−1</sup>. Poisson: S<sub>pure</sub> = Ge<sup>−2G</sup>; S<sub>slotted</sub> = Ge<sup>−G</sup>.</>,
    method: [
      'Assume equal frames and that any overlap destroys the frames involved. Slotted senders start only on a common boundary. In pure ALOHA another start within one frame time T before or after your start overlaps you. Randomized retries reduce repeat collisions.',
      'For N backlogged stations independently attempting with probability p, a named sender succeeds with p(1−p)^(N−1). Multiply by N for any sole sender. For an idle slot all N must wait: multiply (1−p) by itself N times. Subtract the idle and successful probabilities from 1 to get the collision probability.',
      'For Poisson offered load G, include retries in attempts per frame time. The ideal peak is 1/(2e) for pure ALOHA at G=0.5 and 1/e for slotted ALOHA at G=1. A nine-slot observation is not required to equal an average over this model.',
    ],
    example: {
      prompt: 'Read the guide’s trace by slot: 3, 0, 2, 1, 0, 2, 0, 1, 1 attempts. Which slots delivered a frame? Compare the observed throughput with the Poisson predictions at the measured offered load.',
      table: { caption: 'Count each slot exactly once', columns: ['Slots', 'Attempts per slot', 'Outcome'], rows: [
        ['1', '3', 'Collision'], ['3, 6', '2', 'Collision'], ['2, 5, 7', '0', 'Idle'], ['4, 8, 9', '1', 'Success'],
      ] },
      steps: ['Three successful slots give 3/9 = 1/3 useful frames per slot. The offered load is 10/9 attempts per slot. Collisions contribute to the second count but not the first.', 'For G=10/9 the predicted normalized throughputs are about 0.120 (pure) and 0.366 (slotted). For a frame time of 1 ms, 0.366 useful frames per frame time corresponds to about 366 frames/s. Multiply by payload bits per frame to obtain goodput in bit/s.', 'For a different question with exactly three senders and p=1/3, use the finite model: one named sender succeeds with (1/3)(2/3)² = 4/27; the chance that someone succeeds is 3×4/27 = 4/9.'],
    },
    quickCheck: ['Would doubling the attempt rate always improve delivery?', 'No. At first more attempts fill idle time. Beyond the optimal load the added collisions cost more successful deliveries than the extra attempts produce.'],
    drills: [
      drill('ALO-1', 'Named sender or any sender?', 'Four backlogged stations each transmit independently with probability 0.5 in each slot. Assume no capture. Enter probabilities as decimals.', [
        field('Probability one named sender succeeds', 0.0625, 'Require it to send and all three others to wait.', '0.5 × 0.5³ = 0.0625.'),
        field('Probability any one sender succeeds', 0.25, 'How many mutually exclusive choices of sender?', '4 × 0.0625 = 0.25.'),
        field('Collision probability', 0.6875, 'Subtract both idle and successful slots from 1.', 'Idle = 0.5⁴ = 0.0625. Collision = 1 − 0.0625 − 0.25 = 0.6875.'),
      ]),
      drill('ALO-2', 'Measure load and predict throughput', 'Attempts per slot in a trace: 2, 1, 0, 3, 0, 1, 1, 0. All slots last 2 ms. Use the observed G for the Poisson predictions. Round the two predictions to three decimal places.', [
        field('Offered load G (attempts per slot)', 1, 'Add up attempts, including ones in collision slots.', '8 attempts / 8 slots = 1.'),
        field('Observed useful frames/s', 187.5, 'Count the slots with exactly one attempt; use the total elapsed seconds.', 'Three successes in 8 × 0.002 seconds = 187.5 frames/s.'),
        field('Predicted pure normalized throughput', 0.135, 'Use G exp(−2G).', 'exp(−2) ≈ 0.1353 useful frames per frame time.', 0.0005),
        field('Predicted slotted normalized throughput', 0.368, 'Use G exp(−G).', 'exp(−1) ≈ 0.3679. This is a prediction, not the observed 3/8.', 0.0005),
      ]),
    ],
  },
  {
    page: 10, reviewSlides: '33–38', chapters: [6], title: 'Channel access and Ethernet switch learning',
    overview: 'First decide who can send on the link. After a frame arrives, decide where the switch should send it. A time-slot calculation and a switch-table lookup answer different questions.',
    model: <>Useful rate = payload bits delivered per cycle / cycle time. A switch learns from the source and forwards by the destination.</>,
    method: [
      'TDMA reserves full-rate time slots. FDMA reserves simultaneous frequency shares. Either can waste an idle station’s fixed allocation. For polling, charge every poll, including those with no data, but count frame time only for stations that send. Token passing grants access with a circulating token.',
      'Classic shared half-duplex Ethernet uses CSMA/CD: sense, send, detect collision, abort and back off. Wi-Fi uses collision avoidance; propagation delay can still let two stations sense idle. Dedicated full-duplex Ethernet ports do not contend in that way.',
      'For every arriving frame, record source MAC → ingress port in its VLAN. Known unicast elsewhere: forward on that port. Known destination on ingress: filter. Unknown unicast or broadcast: flood to other eligible ports in that VLAN. Entries can age out. EtherType identifies payload protocol; the FCS checks for corruption.',
    ],
    example: {
      prompt: 'Six stations share 12 Mb/s. Only stations 1, 3 and 4 have data; each sends one 1,200-bit payload per turn. Compare fixed TDMA and FDMA shares with polling at 10 µs per station. Then trace an empty six-port switch on one VLAN: B→C′ enters port 2, C′→B enters port 6, and A′ broadcasts ARP on port 4. For each arrival, which entry does the switch learn and which ports transmit?',
      table: { caption: 'Switch state accumulates from one arrival to the next', columns: ['Frame / ingress', 'Learn', 'Outputs'], rows: [
        ['B → C′ on 2', 'B:2', '1, 3, 4, 5, 6'], ['C′ → B on 6', 'C′:6', '2 only'], ['A′ broadcasts ARP on 4', 'A′:4', '1, 2, 3, 5, 6'],
      ] },
      steps: ['TDMA: one frame at full rate takes 100 µs. Three useful frames per six slots gives 3,600 bits / 600 µs = 6 Mb/s. FDMA: each station gets 2 Mb/s continuously, so three active bands also deliver 6 Mb/s.', 'Polling: six polls plus three transmissions take 60 + 300 = 360 µs. Delivering the same 3,600 bits gives 10 Mb/s. The line still runs at 12 Mb/s.', 'In the table, only sources create entries. After the three frames the switch knows B on 2, C′ on 6 and A′ on 4. ARP maps local IP to MAC; it does not populate a switch’s table with IP routes.'],
    },
    quickCheck: ['A laptop on this LAN opens a remote website. Which MAC does it ask about?', 'It resolves the local gateway’s IP to that gateway’s MAC. The IP destination inside the first data frame is the remote server. The ARP broadcast stays in the local VLAN.'],
    drills: [
      drill('MAC-1', 'Calculate two fixed shares', 'Eight sensors share 16 Mb/s. Only two have data. Give each sensor an equal fixed share, no reassignment, one 1,600-bit payload per TDMA turn, no overhead.', [
        field('TDMA slot duration (µs)', 100, 'Only the scheduled sensor uses the full line during its slot.', '1,600 / 16,000,000 seconds = 100 µs.'),
        field('Aggregate useful TDMA rate (Mb/s)', 4, 'How many of the eight reserved slots carry data?', 'Two of eight slots carry payload: (2/8) × 16 = 4 Mb/s.'),
        field('Continuous rate per active FDMA sensor (Mb/s)', 2, 'Divide the full capacity by all reserved bands.', '16/8=2 per sensor; the two active sensors deliver 4 Mb/s together.'),
      ]),
      drill('MAC-2', 'Account for the polling overhead', 'Use eight sensors, two active, a 16 Mb/s link and 1,600-bit payloads. Poll every sensor once per cycle at 25 µs each. Each active sensor then sends one frame; ignore all other overhead.', [
        field('Time for all polls in a cycle (µs)', 200, 'Idle sensors still get polled.', '8 × 25 = 200 µs.'),
        field('Total polling cycle time (µs)', 400, 'Add time to transmit two complete frames.', 'Each frame takes 100 µs. Total = 200 + 2×100 = 400 µs.'),
        field('Useful rate (Mb/s)', 8, 'Divide payload bits by elapsed microseconds.', '3,200 bits / 400 µs = 8 Mb/s. Control overhead consumes half this cycle.'),
      ]),
      drill('LAN-1', 'Follow a print frame and its reply', 'One switch has access ports 1, 2 and 4 in VLAN 10 and port 3 in VLAN 20. Start empty. The laptop L already knows printer P’s MAC. L→P enters 1, P→L enters 4, then a broadcast from Q enters 2. Give output ports in ascending order, separated by spaces.', [
        field('First frame outputs', ['2 4', '2,4', '2, 4'], 'Learn L on 1. Where could unknown P be in VLAN 10?', 'Flood to 2 and 4. Do not send it back to 1 or into VLAN 20.'),
        field('Printer reply outputs', 1, 'The first frame taught the switch where L is.', 'Learn P on 4 and unicast to L on 1.'),
        field('Broadcast outputs', ['1 4', '1,4', '1, 4'], 'The destination is broadcast even though other addresses are known.', 'Learn Q on 2 and flood to 1 and 4. Final entries: L:1, P:4, Q:2.'),
      ]),
    ],
  },
  {
    page: 11, reviewSlides: '39–41', chapters: [7], title: 'Radio path loss, link margin and capacity',
    overview: 'Move a receiver farther from its base station. First estimate how much signal power reaches it; then ask whether it can hear the signal and what rate the channel could support.',
    model: <>P<sub>1</sub> = P<sub>0</sub>(d<sub>0</sub>/d<sub>1</sub>)<sup>n</sup>. Extra loss = 10n log₁₀(d₁/d₀) dB. C = B log₂(1 + S/N).</>,
    method: [
      'Keep frequency, transmitter power and antenna gains fixed. Free space has exponent n=2; use the given exponent indoors. Frequency sets wavelength λ=c/f, whereas bandwidth B is the width of the frequency band.',
      'Use powers in matching linear units for S/N. For an absolute level, dBm = 10 log₁₀(P in mW). Subtract positive additional loss in dB from received dBm; do not subtract dB from watts. Margin = received dBm − minimum required dBm.',
      'Use linear S/N and bandwidth in Hz in Shannon’s formula. A target above C is impossible under the model. A target below C is not a promise of that application throughput.'],
    example: {
      prompt: 'Receive 12 µW at distance d. Double the distance in free space, keeping the same antennas and transmitter. Noise at the new location is 1 µW over 2 MHz. Can this link support 5 Mb/s?',
      steps: ['Double distance: new power = 12 × (1/2)² = 3 µW. Extra loss = 10 log₁₀(4) ≈ 6.02 dB.', 'The linear S/N is 3/1=3. Capacity = 2,000,000 × log₂(4) = 4 Mb/s. The requested 5 Mb/s exceeds this bound.', 'In a separate sensitivity example, start at −60 dBm near the transmitter. After the same move the reading is −66.02 dBm. Against a −68 dBm sensitivity, margin = −66.02 − (−68) = +1.98 dB. A positive margin means the signal clears that threshold.'],
    },
    quickCheck: ['Does doubling distance always cost 6 dB? Does a wireless link require motion?', 'No to both. For n=3 the extra loss is 30 log₁₀(2) ≈ 9.03 dB. A stationary sensor can use a wireless link. Two senders may each be below the other’s sensing threshold and still both reach the same receiver: hidden terminals.'],
    drills: [
      drill('RAD-1', 'Distinguish carrier, width and rate', 'Signal band: 2.390–2.410 GHz, carrier 2.400 GHz. Use c=300,000,000 m/s. The linear signal/noise power ratio is 7.', [
        field('Wavelength (m)', 0.125, 'Use the carrier frequency in Hz.', '300,000,000 / 2,400,000,000 = 0.125 m.'),
        field('Bandwidth (MHz)', 20, 'Subtract the two band edges.', '0.020 GHz = 20 MHz.'),
        field('Ideal capacity (Mb/s)', 60, 'log₂(1+7) = 3.', '20 MHz × 3 bits/s/Hz = 60 Mb/s.'),
      ]),
      drill('LOSS-1', 'Move a receiver indoors', 'Measured signal power at 5 m is 24 µW. Estimate it at 10 m using measured exponent n=3 and fixed gains. Noise is 1 µW over 1 MHz. Round loss to two decimal places.', [
        field('New received power (µW)', 3, 'Double the distance with exponent three.', '24 × (5/10)³ = 24/8 = 3 µW.'),
        field('Additional loss (dB)', 9.03, 'Use the logarithm of the power ratio, not the remaining power.', '10 log₁₀(8) = 9.0309… dB.', 0.005),
        field('Ideal capacity (Mb/s)', 2, 'Divide the two powers in µW first.', 'S/N=3. Capacity = 1 MHz × log₂(4) = 2 Mb/s.'),
      ]),
      drill('LOSS-2', 'Decide whether the receiver has margin', 'Near reading −61 dBm. At the farther location there is 7 dB of additional path loss. Receiver sensitivity is −65 dBm. Use signed numbers; enter yes or no for the decision.', [
        field('Far received level (dBm)', -68, 'Loss makes a negative level more negative.', '−61 − 7 = −68 dBm.'),
        field('Link margin (dB)', -3, 'Received level minus required level.', '−68 − (−65) = −3 dB.'),
        field('Does the far signal meet the sensitivity requirement?', 'no', 'Compare the far reading with the minimum.', 'The signal is 3 dB below the required level.'),
      ]),
    ],
  },
  {
    page: 12, reviewSlides: '42–44', chapters: [7], title: 'Radio multipath: echoes and symbol overlap',
    overview: 'A car can receive a direct transmission and a copy reflected by a building. The building is not another IP router. Both waves carry the same transmission across one wireless link.',
    model: <>Arrival time τ = total path length / c. Delay spread Δτ = latest − earliest arrival. Compare Δτ / T<sub>s</sub> with one symbol period.</>,
    method: [
      'Use the entire distance travelled by each copy. If a reflected length already includes both legs, do not double it again. With c = 300 m/µs, metres divided by 300 give microseconds.',
      'Compare arrival times, not absolute path lengths or the reflected arrival alone. Without a guard interval, echoes can spill into later symbols. Overlap creates the possibility of intersymbol interference; it does not prove that the receiver decoded a wrong bit.',
      'Fields add with phase. For equal amplitudes A, perfectly aligned copies give amplitude 2A and four times the one-copy power. Exactly opposite copies cancel; unequal opposing amplitudes leave a residual. Length difference alone does not fix phase without frequency and reflection information.',
    ],
    example: {
      prompt: 'Direct path: 150 m. Total reflected path: 240 m. Symbol period: 0.25 µs. Assume no guard interval. Does the echo extend into a later symbol?',
      table: { caption: 'Arrival measured from the same transmission instant', columns: ['Path', 'Length', 'Arrival', 'Excess delay'], rows: [
        ['Direct', '150 m', '150/300 = 0.50 µs', '0'], ['Reflected', '240 m', '240/300 = 0.80 µs', '0.30 µs'],
      ] },
      steps: ['Spread = 0.80−0.50 = 0.30 µs. Independent check: (240−150)/300 gives the same value.', '0.30/0.25 = 1.2 symbol periods. A copy of an earlier symbol can overlap a later direct symbol. Delay spread measures echoes in time; coherence time measures how quickly the channel itself changes.'],
    },
    quickCheck: ['How do path loss, multipath fading and ECMP differ?', 'Path loss models the average decrease in received power with distance. Interference between copies can produce peaks and fades over small position changes, even without a large distance change. ECMP instead selects between network next hops. Antenna diversity uses multiple observations of the same information for reliability; spatial multiplexing sends different streams on distinguishable spatial paths.'],
    drills: [
      drill('MP-1', 'Calculate an echo’s excess delay', 'Direct path = 210 m. Total reflected path = 315 m. Propagation speed = 300 m/µs. Symbol period = 0.25 µs; no guard interval.', [
        field('Direct arrival (µs)', 0.7, 'Divide total metres by speed in metres per microsecond.', '210/300 = 0.70 µs.'),
        field('Reflected arrival (µs)', 1.05, '315 m already includes both reflected legs.', '315/300 = 1.05 µs.'),
        field('Delay spread (µs)', 0.35, 'Subtract earliest from latest.', '1.05−0.70 = 0.35 µs.'),
        field('Spread in symbol periods', 1.4, 'Divide the spread, not the reflected arrival, by 0.25.', '0.35/0.25=1.4. With no guard interval an echo can overlap a later symbol.'),
      ]),
      drill('MP-2', 'Add waves, then compute power', 'At one receiver the direct and reflected copies of a tone have amplitudes 3 and 2 in the same units. Compare power at fixed impedance relative to the direct copy alone. Give ratios as decimals to three places.', [
        field('Aligned amplitude', 5, 'Add the amplitudes before squaring.', 'Aligned fields add: 3+2=5.'),
        field('Aligned power / direct-only power', 2.778, 'Power is proportional to squared amplitude.', '5²/3² = 25/9 ≈ 2.778.', 0.0005),
        field('Opposite-phase power / direct-only power', 0.111, 'The echo is weaker than the direct copy.', '(3−2)²/3² = 1/9 ≈ 0.111. Complete cancellation would require equal amplitudes.', 0.0005),
      ]),
    ],
  },
]
