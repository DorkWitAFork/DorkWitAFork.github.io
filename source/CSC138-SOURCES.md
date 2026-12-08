# CSC 138 networking study materials

## Scope and sequence

Chapter 4 retains the original 13 lesson IDs and eight activity IDs. Six appended
lessons finish the supplied data-plane material, giving 19 lessons, 15 activities,
and 42 quiz questions. Chapter 5 retains the nine original routing-algorithm lessons and
adds five on routing protocols and SDN. Chapter 6 covers both supplied decks. Chapter 7
starts with radio and Wi-Fi, followed by the remaining topics in the current wireless deck.
`#/student/csc138/final` follows the final study guide below. The earlier mixed Chapters 5–7 quiz and two written problems are available under **Extra practice**.

## Final exam study guide

Primary source: **Bang Tran, CSC/CPE 138, Fall 2026, `Final Exam Study Guide/CSC138_Final_Study_Guide.pdf`**. Page numbers below refer to the uploaded 12-page PDF. The companion explains the guide examples in original prose and tables. Problem codes identify new exercises for the same skills, not a separate instructor answer key.

| Guide pages | Skills | Practice references |
| --- | --- | --- |
| 1 | TCP congestion versus flow control, loss traces and Reno recovery | TCP-1 |
| 2–4 | IPv4 capacity, alignment and longest prefix; two-way NAT/PAT; IPv6 notation, headers and tunneling | SUB-1/2, NAT-1/2, IP6-1/2 |
| 5–7 | SDN priority and table miss; Dijkstra, next hops and ECMP; synchronous Bellman-Ford updates | SDN-1/2, LS-1/2, DV-1/2 |
| 8–10 | Parity, checksum and CRC; finite, observed and Poisson ALOHA; TDMA/FDMA, polling and switch learning | CRC-1, ALO-1/2, MAC-1/2, LAN-1 |
| 11–12 | Wavelength, power, path loss, sensitivity margin and Shannon capacity; multipath delay spread, phase and symbol overlap | RAD-1, LOSS-1/2, MP-1/2 |

The **Practice final** interleaves two original questions per guide page. Scores and worksheet answers are for the current visit only and do not update chapter records. Use the resource-grid, scheduling and handover questions in Extra practice for broader wireless review.

| Source | Lessons / practice |
| --- | --- |
| Chapter4-Data Plane-IP-Addressing-Problem.pdf | Aligned subnet allocation, usable capacity, host/broadcast ranges |
| Chapter4-Data Plane-NAT-IPV6.pdf | NAT mappings, IPv6 header sizing, inner/outer tunnel endpoints |
| Chapter4-Generalized-Forwarding-Middleboxes.pdf | Flow matches/actions/priorities/counters; middleboxes, IP hourglass, end-to-end argument, NFV |
| Chapter4-Generalized-Forwarding-Middleboxes-Problem-Review.pdf | Typed NAT trace, tunnel-header analysis, constrained flow-rule construction |
| Chapter5 - Link State Algorithm.pdf | Control structures, weighted graphs, Dijkstra trace, predecessor/next-hop table, complexity |
| Chapter5 - Distance Vector Algorithm.pdf | Bellman-Ford candidates, synchronous DV rounds, cost-change trace, LS/DV comparison |
| Chaptert 4 - Computer Networking, EBook, Global Edition.pdf | Supporting sections 4.3.2–4.5, especially NAT, IPv6, generalized forwarding, architecture |
| Chapter5 - OSPF-BGP-SDN.pdf | Slides 3–8: autonomous systems and OSPF areas; 10–23: BGP sessions, policy, next-hop resolution and hot-potato routing; 25–37: traffic engineering and SDN controllers |
| Chaptert 5 - Computer Networking, EBook, Global Edition.pdf | §§5.1–5.5. Poisoned reverse and BGP decision-order examples use textbook support. ICMP and management appear only on the uploaded deck roadmaps. |
| Chapter6 - Introduction-LAN.pdf | Slides 4–16: frame services, parity/checksum/CRC; 18–41: medium access and timing problems; 43–55: MAC addresses, ARP and two-LAN forwarding |
| Chapter6_VLAN.pdf | Slides 3–8: VLANs, trunks and 802.1Q; 10–15: MPLS; 17–22: data centers; 24–31: DHCP through HTTP; 35: pure ALOHA |
| Chapter 6 -Computer Networking, EBook, Global Edition.pdf | §§6.1–6.7, printed pp. 480–547. Ethernet and self-learning (§§6.4.2–6.4.3) explain the switches used in the lecture examples. |
| Chapter7_Wireless and Mobile Networks.pdf | Current 9th-edition lecture deck: slides 2–48 radio, MIMO, modulation and coding; 49–74 OFDMA and Wi-Fi; 75–119 RAN, scheduling, attachment and energy; 120–136 core and mobility; 137–154 Bluetooth, satellite and IoT |
| Chapter 7 - Computer Networking, EBook, Global Edition.pdf | 8th-edition Global text, especially §§7.1–7.4 and 7.5–7.6 for link quality, Wi-Fi, LTE and mobility. Section numbers in this book do not correspond one-to-one to the newer deck. |

## Source clarifications

- The subnet-review answer `.32/26` is unaligned: a /26 boundary within a /24 is
  a multiple of 64. The fresh-allocation exercise packs the larger /26 first,
  then the /27, and explicitly states that router interfaces are counted.
- DV slide 18's equations give c's first-round distance to e as 2 and to d as
  infinity; the printed vector appears to swap those entries. The lesson follows
  the equations/topology and calls out this discrepancy.
- IPv6 has no **router** fragmentation; sources may use a fragmentation extension
  header. Its Payload Length excludes the 40-byte base header.
- The simple Dijkstra implementation is O(n²). Message dissemination counts have
  separate assumptions: the slide's efficient-broadcast model versus general
  flooding bounds involving the number of links.
- Historical IPv6 adoption figures are not presented as current statistics.
- BGP uses TCP before OPEN. Nearest-exit examples specify which earlier attributes tie; hot-potato routing need not minimize the entire path.
- Use 0 **dB** (a linear ratio of 1) for equal signal and noise powers. The LTE grid examples use 0.5 **ms** per seven-symbol slot. Do not confuse multipath delay spread with channel coherence time.

## Exercise behavior

`NetworkWorksheet` checks each field on submission, tolerates case/outer spacing,
provides hints and worked solutions, and gates activity completion on a successful
check. Solutions are available for self-study and do not automatically award
completion. Dijkstra breaks ties alphabetically; any changed answer invalidates
the checked step. DV uses an immutable previous-round snapshot for all routers.
The shared six-node topology allows comparison of both algorithms' results.

Saved completion IDs remain valid. Attempted quizzes keep their original best-score
denominator. New chapters start with the current question count; final review
does not write a result to any chapter's quiz record.
All new routes also work through the legacy `/csc138/` redirect.
