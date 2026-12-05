import type { Lesson, QuizQuestion } from '../types'
import type { NetworkWorksheet } from './networkWorksheets'

export const protocolsDeck = 'Chapter5 - OSPF-BGP-SDN.pdf'
const source = (slides: string, section: string) => `${protocolsDeck}, slides ${slides}; textbook §${section}`

export const protocolLessons: Lesson[] = [
  {
    id: 'ch5-autonomous-systems', number: '10', title: 'Routing Inside and Between Autonomous Systems', eyebrow: 'Who chooses the exit?', minutes: 18,
    summary: 'Follow an external destination from an AS-level announcement down to the outgoing interface at one router.',
    objectives: ['Explain why administrative boundaries matter', 'Separate external reachability from the internal route to a gateway'],
    sections: [
      { title: 'Why one global graph is the wrong model', body: 'A campus controls its internal links. Its two providers control theirs. Even if everyone could store every link cost, the campus cannot demand transit through a provider that has not agreed to carry its traffic. An autonomous system (AS) groups networks under a common routing administration. Hierarchy limits the detail exchanged and lets each AS choose its own policy.' },
      { title: 'Two decisions for one prefix', body: 'Suppose an internal router R learns that prefix X is reachable through gateway G. Inter-AS routing supplied reachability to X. R still needs an internal path to G. If the cheapest such path starts R → S on interface 2, R’s entry for X can point to interface 2. R need not have a physical link to G or know the internal topology of the neighboring AS.' },
      { title: 'Choose the right family', body: 'Within a domain, OSPF and IS-IS use link state; RIP and EIGRP belong to the distance-vector family. BGP exchanges paths to prefixes between domains. A border router participates in both kinds of routing. Hearing information over an internal BGP session does not turn BGP into the protocol that computes the internal least-cost paths.' },
    ], keyTerms: ['autonomous system', 'gateway router', 'intra-AS', 'inter-AS'], source: source('3–6, 10–12', '5.3–5.4'),
  },
  {
    id: 'ch5-ospf-areas', number: '11', title: 'OSPF Areas and the Backbone', eyebrow: 'From advertisements to a shortest-path tree', minutes: 25,
    summary: 'Decide what a router learns inside its OSPF area, and how it reaches another area or an external AS.',
    objectives: ['Trace flooding and local SPF computation', 'Distinguish an area border router from an AS boundary router', 'Calculate the cost of reaching a prefix via an area exit'],
    sections: [
      { title: 'Flood link state, compute locally', body: 'OSPF carries its messages directly over IP. A router describes its links and costs in link-state advertisements (LSAs). Routers in the same area build a topology database and each runs Dijkstra from itself. They share a map, not necessarily a first hop. Authentication can protect the exchange when configured; it does not make link costs identical.' },
      { title: 'Scale the map by area', body: 'In the two-level model, area border routers (ABRs) connect a nonbackbone area to area 0. Detailed topology advertisements generally stay inside their area; reachability and costs can be advertised between areas via the backbone. A router inside area 2 need not reconstruct every link in area 3. An AS boundary router (ASBR) introduces external routes. These roles describe different boundaries; one physical router can perform both.' },
      { title: 'Example: add the two costs', body: 'R can reach ABR A for cost 2 and ABR B for cost 6. For the same inter-area prefix, A advertises remaining cost 8 and B advertises 3. Assuming comparable OSPF inter-area routes, compare 2+8=10 with 6+3=9. Choose B. Choosing the closest ABR alone would give the wrong path.' },
    ], keyTerms: ['OSPF', 'LSA', 'area 0', 'ABR', 'ASBR', 'SPF'], source: source('6–8', '5.3 (pp. 425–429)'),
  },
  {
    id: 'ch5-bgp-advertisements', number: '12', title: 'Read a BGP Advertisement', eyebrow: 'A prefix and a path', minutes: 25,
    summary: 'Track an announcement across two AS boundaries, then distinguish the control message from the data path it enables.',
    objectives: ['Trace eBGP and iBGP advertisements', 'Read AS-PATH and NEXT-HOP', 'Identify which message changes reachability'],
    sections: [
      { title: 'Read the route from the receiver’s side', body: 'AS 30 originates a prefix. AS 20 learns the path [30] from its external neighbor. If AS 20 exports it to AS 10, the path it announces is [20, 30]. A packet from AS 10 following that route visits AS 20 first. AS-PATH names domains, not individual routers. A router normally rejects a path containing its own AS to avoid a routing loop.' },
      { title: 'Pass reachability inward', body: 'eBGP peers are in different autonomous systems. iBGP peers belong to the same AS and distribute reachability internally without prepending that AS again. NEXT-HOP is a router IP address used to resolve how to reach the advertised prefix. An internal router looks it up using its routing information; AS-PATH alone cannot tell it which local interface to use.' },
      { title: 'A session and its messages', body: 'BGP peers exchange messages over a long-lived TCP connection. Once TCP is established, OPEN proposes BGP session parameters. KEEPALIVE confirms the opening exchange and maintains liveness. UPDATE announces a route or withdraws reachability. NOTIFICATION reports a session error and ends the session. A silent destination application cannot by itself tell you a BGP route was withdrawn.' },
    ], keyTerms: ['eBGP', 'iBGP', 'AS-PATH', 'NEXT-HOP', 'UPDATE', 'withdrawal'], source: source('11–17, 20–21', '5.4.1–5.4.3'),
  },
  {
    id: 'ch5-bgp-policy', number: '13', title: 'Choose and Export a BGP Route', eyebrow: 'Policy before internal distance', minutes: 28,
    summary: 'Work through import policy, path selection, local forwarding and export policy as four separate decisions.',
    objectives: ['Apply a stated BGP decision order', 'Use hot-potato routing only among eligible exits', 'Explain how a multihomed customer avoids offering transit'],
    sections: [
      { title: 'First ask which routes may compete', body: 'An import policy can reject a route or give it a local preference. For the exam model, assume routes to the same prefix, reachable next hops and no unstated differences. Compare higher local preference first, then shorter AS-PATH, then smaller internal cost to the exit. If a problem states that only nearest-exit cost matters, start with its eligible exits. Do not choose by AS hop count or distance alone when a higher-ranked policy differs.' },
      { title: 'Work a nearest-exit decision', body: 'West and East both offer the same prefix at preference 100 with two-AS paths. Internal costs are 7 to West and 3 to East: choose East. This is hot-potato routing: hand off the packet at the cheaper internal exit. If West’s preference becomes 200, West wins even at cost 7. Neither rule claims to minimize end-to-end delay.' },
      { title: 'Export controls the paths others learn', body: 'A customer C buys service from providers P and Q. C may use either provider itself while declining to export P-learned routes to Q. Q can still reach C’s own prefix, but does not learn from C a path to P’s other destinations. A valid physical path is not necessarily advertised. Import affects what the local network can use; export affects what it offers its neighbors.' },
    ], keyTerms: ['import policy', 'local preference', 'hot-potato routing', 'export policy', 'transit'], source: source('15–23', '5.4.3, 5.4.5'),
  },
  {
    id: 'ch5-sdn-controller', number: '14', title: 'Trace a Decision Through an SDN Controller', eyebrow: 'State, policy and forwarding', minutes: 25,
    summary: 'Follow a failed-link report up to a routing application and the replacement forwarding rules back down to the switches.',
    objectives: ['Trace northbound and southbound interactions', 'Explain logical centralization and physical replication', 'Show when a destination-only rule cannot express a policy'],
    sections: [
      { title: 'What link weights cannot express', body: 'Suppose two traffic classes arrive at the same switch with the same destination prefix. The operator wants voice to use output 1 and bulk transfers to use output 2. Changing a shared weight may move both classes. Even equal-cost multipath does not by itself encode this class policy. Generalized forwarding can match a class field as well as the destination.' },
      { title: 'Three roles, two interfaces', body: 'Switches hold match/action entries and forward locally. The controller maintains network-wide link, host and switch state; it can run on multiple machines while exposing one logical view. Applications read that view and request policy changes through the northbound interface. The southbound interface connects the controller and switches; OpenFlow is one example.' },
      { title: 'Follow a link failure', body: 'A switch reports a port change to the controller. The controller updates its topology; a routing application uses that topology to choose a replacement path. The controller translates the decision into entries and installs them at the affected switches. Later matching packets follow those entries without visiting the controller. If the topology view is stale, the application can still compute a path through the failed link.' },
    ], keyTerms: ['traffic engineering', 'northbound API', 'southbound API', 'controller state', 'OpenFlow'], source: source('25–37', '5.5'),
  },
]

export const protocolGlossary: Array<[string, string]> = [
  ['Autonomous system (AS)', 'A routing domain under a common administration.'], ['OSPF area', 'A scope for detailed link-state information inside an AS; area 0 is the backbone.'],
  ['ABR / ASBR', 'An ABR connects OSPF areas. An ASBR introduces routes external to OSPF.'], ['AS-PATH', 'The AS sequence attached to a BGP prefix advertisement.'],
  ['NEXT-HOP', 'The BGP next-hop IP whose reachability must be resolved to forward a packet.'], ['Hot-potato routing', 'Use the least costly internal path to an otherwise eligible exit.'],
  ['Northbound / southbound', 'Controller-to-application / controller-to-device interfaces; each can carry messages in both directions.'],
]

export const protocolQuestions: QuizQuestion[] = [
  { id: 'ch5-proto-q1', prompt: 'R learns a route to external prefix X via gateway G. Its shortest internal path to G starts on interface 4. What belongs in R’s forwarding table?', choices: ['A separate output for each AS in the path', 'X → the interface that received the advertisement', 'X → interface 4', 'G → X’s first host address'], answer: 2, explanation: 'BGP supplies reachability and the exit; internal routing resolves that exit to a local output. The control message’s arrival interface need not be the data path.' },
  { id: 'ch5-proto-q2', prompt: 'Two OSPF routers in the same area have converged on the same link-state database. Why might their next hops to X differ?', choices: ['Each roots its shortest-path tree at itself', 'Each must receive a different AS-PATH for X', 'Only one router runs Dijkstra', 'Each LSA prescribes a different next hop to each receiver'], answer: 0, explanation: 'A shared topology does not imply a shared source. The first edge on the least-cost path depends on where that path starts.' },
  { id: 'ch5-proto-q3', prompt: 'For the same inter-area prefix, A advertises remaining cost 4 and B advertises 1. R’s internal costs to A and B are 2 and 8. Which exit and cost does R select?', choices: ['B, cost 1', 'A, cost 2', 'B, cost 9', 'A, cost 6'], answer: 3, explanation: 'Compare total costs: 2+4=6 via A; 8+1=9 via B. Neither distance to the border nor the advertised cost alone is sufficient.' },
  { id: 'ch5-proto-q4', prompt: 'A router connects area 4 to area 0 but injects no external routes. Which role is established by these facts?', choices: ['AS boundary router', 'Area border router', 'External BGP peer', 'Route origin for all other areas'], answer: 1, explanation: 'The boundary described is between OSPF areas. An ASBR injects external routes, a separate job.' },
  { id: 'ch5-proto-q5', prompt: 'AS 50 receives [70, 90] for prefix X via eBGP. It passes the route to an internal peer, then exports to AS 20. Which paths are seen in that order?', choices: ['[50,70,90]; [20,50,70,90]', '[70,90]; [50,70,90]', '[90,70]; [90,70,50]', '[70,90]; [70,90]'], answer: 1, explanation: 'Internal distribution does not add AS 50. On ordinary eBGP export, AS 50 prepends its own number, not the receiver’s.' },
  { id: 'ch5-proto-q6', prompt: 'Peers have an established TCP and BGP session. One prefix becomes unreachable but the session stays up. Which message communicates the change?', choices: ['OPEN', 'KEEPALIVE', 'UPDATE with a withdrawal', 'NOTIFICATION followed by a new OPEN'], answer: 2, explanation: 'UPDATE carries withdrawals as well as new routes. Withdrawing a single prefix does not require closing the peer session.' },
  { id: 'ch5-proto-q7', prompt: 'AS 12 receives two routes to X. Which should it reject under ordinary AS loop detection?', choices: ['[4, 12, 8]', '[4, 21, 8]', '[21, 8]', '[8]'], answer: 0, explanation: 'AS 12 appears in [4,12,8]. Accepting that advertisement would make a path depend on a route through the receiver itself.' },
  { id: 'ch5-proto-q8', prompt: 'R chooses by higher local preference, then shorter AS-PATH, then lower internal cost. East has (150, 4 ASes, cost 8); West has (100, 2 ASes, cost 1). Which fact decides?', choices: ['West is the nearest exit', 'West minimizes AS hops', 'East has higher internal cost', 'East has higher local preference'], answer: 3, explanation: 'The first criterion already chooses East. Neither West’s shorter AS-PATH nor its lower internal cost breaks a tie that does not exist.' },
  { id: 'ch5-proto-q9', prompt: 'Two feasible routes tie on all attributes before internal distance. East costs 9 and West costs 5 inside this AS. What does selecting West establish?', choices: ['The end-to-end RTT is smaller', 'The AS uses fewer internal cost units before handing off', 'The external AS path is shorter', 'The receiving AS will use the same return path'], answer: 1, explanation: 'Hot-potato routing minimizes the local cost to the exit in this comparison, without a guarantee about delay or return traffic.' },
  { id: 'ch5-proto-q10', prompt: 'A multihomed customer advertises only its own prefix to both providers. Which outcome is consistent with that policy?', choices: ['It must remove one physical uplink', 'It cannot receive routes from either provider', 'Both providers can reach the customer without learning provider-to-provider transit through it', 'Its internal paths must use OSPF area 0 exclusively'], answer: 2, explanation: 'The customer can import routes for its own use while withholding their export to its other provider.' },
  { id: 'ch5-proto-q11', prompt: 'A routing application reads the controller’s topology and requests a policy change. The controller then installs entries in switches. Which interface pair is involved?', choices: ['Northbound, then southbound', 'Southbound, then northbound', 'eBGP, then iBGP', 'Northbound for both operations'], answer: 0, explanation: 'The names describe which layers communicate, not whether a particular message is moving up or down.' },
  { id: 'ch5-proto-q12', prompt: 'Two flows at the same switch have the same destination but different traffic classes. A policy specifies a distinct output for each class. What extra capability does the switch need?', choices: ['A shorter OSPF refresh interval', 'A larger AS-PATH limit', 'One lower cost for the shared destination', 'A rule that distinguishes a field other than the destination'], answer: 3, explanation: 'A destination-only lookup sees identical keys. Matching the class allows the controller to implement the two different actions.' },
]

export const protocolWorksheets: NetworkWorksheet[] = [
  { id: 'ch5-area-exit', title: 'Resolve an OSPF area exit', prompt: 'R sees comparable inter-area routes to P. Internal costs: R→A=4 on interface 1; R→B=7 on interface 2. ABRs A and B advertise remaining costs of 6 and 1. Give numeric costs and the chosen interface.', fields: [
    { label: 'Total cost through A', answers: ['10'], hint: 'Count the path on both sides of A.', explanation: '4 internal + 6 advertised = 10.' },
    { label: 'Total cost through B', answers: ['8'], hint: 'Do not compare only the distances to the two ABRs.', explanation: '7 + 1 = 8. B is farther away but has the better total route.' },
    { label: 'Local output for P', answers: ['2', 'interface 2'], hint: 'Follow the lower total back to its first interface.', explanation: '8 < 10, so packets leave R toward B on interface 2.' },
  ] },
  { id: 'ch5-policy-plan', title: 'Apply BGP policy, then resolve the next hop', prompt: 'Same prefix, both exits reachable. Rank routes by higher preference, shorter AS-PATH, then smaller internal cost. North: preference 200, path [40, 80], internal cost 9, local output 3. South: preference 100, path [60, 80], cost 2, output 1. For the second case lower North’s preference to 100.', fields: [
    { label: 'First case: exit (North or South)', answers: ['North'], hint: 'Which comparison is first?', explanation: 'North’s preference 200 beats 100 before internal cost matters.' },
    { label: 'Second case: exit', answers: ['South'], hint: 'Count ASes on each path before applying the internal tie-breaker.', explanation: 'Both feasible paths have two ASes and now tie at preference 100. The smaller internal cost is 2 via South.' },
    { label: 'Second case: local forwarding interface', answers: ['1', 'interface 1'], hint: 'Use the internal route to the winning exit.', explanation: 'The selected route’s next hop resolves to local interface 1; the number of external hops is not the interface number.' },
  ] },
  { id: 'ch5-sdn-change', title: 'Trace an SDN link change', prompt: 'Switch S reports a failed port. A routing app reads the revised graph and the controller sends replacement rules. For each interface enter northbound or southbound; for the final field enter switch, controller or app.', fields: [
    { label: 'Port report: S to controller', answers: ['southbound'], hint: 'Look at the device on one end of this exchange.', explanation: 'Reports from switches and commands to switches both cross the southbound interface.' },
    { label: 'Topology read: app to controller', answers: ['northbound'], hint: 'Which interface exposes state to applications?', explanation: 'The application reads the controller’s network view through its northbound interface.' },
    { label: 'Owner of the per-packet lookup after installation', answers: ['switch'], hint: 'Distinguish computing a rule from executing it.', explanation: 'The switch applies the installed rule locally at forwarding time.' },
  ] },
]
