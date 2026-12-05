import { RoutingGraphVisual } from './RoutingGraphVisual'

const concepts: Record<string, { title: string; steps: string[]; caption: string }> = {
  'ch4-subnet-allocation': { title: 'Pack aligned blocks first', steps: ['B: .0–.63 /26', 'A: .64–.95 /27', 'Free: .96–.255'], caption: 'Within 126.91.140.0/24: largest required block first. Free space is contiguous but not a single CIDR block.' },
  'ch4-nat': { title: 'Translate and reverse', steps: ['LAN: 10.0.0.1:3345', 'NAT mapping ↔', 'WAN: 138.76.29.7:5001'], caption: 'Outgoing source translation; incoming destination translation. The remote server endpoint does not change.' },
  'ch4-ipv6': { title: 'IPv6 packet layout', steps: ['40-byte base header', 'Optional extension headers', 'Transport + data'], caption: 'Payload Length counts everything after the base header. Next Header tells the receiver how to interpret what comes next.' },
  'ch4-tunneling': { title: 'Two layers of endpoints', steps: ['Outer IPv4: B → E', 'Inner IPv6: A → F', 'Upper-layer payload'], caption: 'B encapsulates, the IPv4 network forwards toward E, and E removes the outer header. The inner endpoints remain A and F.' },
  'ch4-generalized-forwarding': { title: 'Flow-table pipeline', steps: ['Match fields + ingress', 'Resolve by priority', 'Action + counters'], caption: 'Generalized forwarding can match several protocol layers, then forward, drop, modify, or send a packet to a controller.' },
  'ch4-middleboxes': { title: 'Assistance along the path', steps: ['Sender verifies', 'Network forwards / filters / translates', 'Receiver verifies'], caption: 'Middleboxes add useful on-path behavior, but complete application correctness may still require endpoint knowledge.' },
  'ch5-control-plane': { title: 'Control supplies the data plane', steps: ['Exchange control information', 'Compute and install table', 'Forward packets locally'], caption: 'Per-router algorithms or SDN control determine information that local forwarding uses.' },
  'ch5-bellman-ford': { title: 'Compare complete candidates to z', steps: ['Via v: 2 + 5 = 7', 'Via x: 1 + 3 = 4 ✓', 'Via w: 5 + 3 = 8'], caption: 'Choose the smallest local-link cost plus neighbor advertisement, not the smallest advertisement alone.' },
  'ch5-dv-changes': { title: 'A stale estimate feeds back', steps: ['y hears z: 5', 'y advertises 6 via z', 'z advertises 7 via y', 'y advertises 8 via z'], caption: 'After x–y rises to 60, stale advertisements form a circular dependency. Plain DV eventually reaches the better available costs, but bad news travels slowly.' },
  'ch5-ls-vs-dv': { title: 'Two ways to learn paths', steps: ['LS: distribute local link state widely', 'DV: share destination costs with neighbors', 'Both: compute local next hops'], caption: 'The algorithms differ in knowledge and exchanges, not in the basic goal of supplying forwarding information.' },
  'ch5-autonomous-systems': { title: 'An external prefix becomes a local output', steps: ['Learn X through gateway G', 'Find the internal path to G', 'Install X → first interface'], caption: 'A usable forwarding entry needs both external reachability and internal connectivity.' },
  'ch5-ospf-areas': { title: 'From area 1 to area 2', steps: ['Internal router in area 1', 'ABR into area 0', 'Backbone path', 'ABR into area 2'], caption: 'An inter-area path can cross two area boundaries without crossing an autonomous-system boundary.' },
  'ch5-bgp-advertisements': { title: 'Advertisement for prefix X', steps: ['AS 30 originates X', 'AS 20 receives [30]', 'AS 10 receives [20, 30]'], caption: 'Announcements travel outward from the origin. Packets from AS 10 following this path travel toward AS 20, then AS 30.' },
  'ch5-bgp-policy': { title: 'Compare routes for one prefix', steps: ['Discard ineligible routes', 'Compare policy and path attributes', 'Break remaining ties by exit cost', 'Resolve to a local interface'], caption: 'An earlier policy difference can decide the route before the internal distance is considered.' },
  'ch5-sdn-controller': { title: 'React to a port failure', steps: ['Switch reports port down', 'Controller updates topology', 'App requests new path', 'Controller installs entries'], caption: 'Device reports and rule installation use the southbound API. The application uses the northbound API.' },
  'ch6-one-link': { title: 'A datagram crosses a router', steps: ['Receive frame on link 1', 'Remove link header and trailer', 'Look up the IP destination', 'Build a frame for link 2'], caption: 'The next link may use a different framing protocol.' },
  'ch6-arp-hop': { title: 'One remote destination, two Ethernet headers', steps: ['LAN 1: A → R-in', 'R routes the datagram', 'LAN 2: R-out → B'], caption: 'Inside both frames the IP datagram is addressed from host A to host B (no NAT). ARP on LAN 1 resolves R-in.' },
  'ch6-ethernet-vlan': { title: 'VLAN 10 spans two switches', steps: ['Untagged access frame at S1', 'Trunk frame tagged VLAN 10', 'Untagged VLAN 10 access frame at S2'], caption: 'The trunk extends VLAN 10; a host on a VLAN 20 access port is outside its broadcast domain.' },
  'ch6-mpls': { title: 'Trace the label on the wire', steps: ['Ingress: push 16', 'Transit: swap 16 for 28', 'Exit: pop 28'], caption: 'The IP destination stays in the inner header while the outer forwarding label can change at each hop.' },
  'ch6-web-trace': { title: 'A new client with cold caches', steps: ['DHCP: configure', 'ARP: find gateway MAC', 'DNS: resolve server IP', 'TCP then HTTP'], caption: 'This ordering assumes an off-link resolver and a new plain-HTTP-over-TCP connection.' },
  'ch7-channel-mimo': { title: 'Two senders, one receiver', steps: ['A reaches B', 'C also reaches B', 'A and C cannot sense each other'], caption: 'A simultaneous transmission can collide at B even when both senders sense idle.' },
  'ch7-ofdma': { title: 'Count the two axes before counting bits', steps: ['12 subcarriers', '7 symbol intervals each', '84 resource elements', 'QPSK: 168 coded bits'], caption: 'One LTE example block, one spatial layer, with all elements available for data.' },
  'ch7-wifi': { title: 'Reserved Wi-Fi exchange', steps: ['H → AP: RTS', 'AP → H: CTS', 'H → AP: DATA', 'AP → H: ACK'], caption: 'A hidden neighbor can defer on hearing CTS even if it never heard H’s RTS.' },
  'ch7-ran': { title: 'Send queued uplink data', steps: ['UE requests resources on PUCCH', 'gNodeB grants them on PDCCH', 'UE sends data on PUSCH'], caption: 'Request and grant are control information; the final transmission carries user data.' },
  'ch7-core-mobility': { title: 'Redirect the downlink tunnel', steps: ['UPF → old base station', 'Target reserves radio resources', 'Core switches tunnel path', 'UPF → new base station'], caption: 'With the same anchored session, the inner datagram continues to address the UE.' },
}

export function Csc138NetworkVisual({ lessonId }: { lessonId: string }) {
  const concept = concepts[lessonId]
  if (concept) return <figure className="lesson-visual"><div className="network-concept-flow">{concept.steps.map((step, index) => <span key={step}>{index + 1}. {step}</span>)}</div><figcaption><strong>{concept.title}</strong>{concept.caption}</figcaption></figure>
  if (lessonId.startsWith('ch5-')) return <div className="lesson-visual"><RoutingGraphVisual/></div>
  return null
}

export function hasNetworkVisual(lessonId: string) { return lessonId in concepts || lessonId.startsWith('ch5-') }
