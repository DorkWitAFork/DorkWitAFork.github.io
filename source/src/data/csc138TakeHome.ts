import { cidrBlock, formatIpv4 } from '../lib/ipv4'
import type { QuizQuestion } from '../types'
import { worksheetField as field, type NetworkWorksheet } from './networkWorksheets'

type TakeHomeCase = NetworkWorksheet & {
  slides: string
  graphSource?: string
  exam: Omit<QuizQuestion, 'id'>
}

// Accept the deck's last-octet shorthand as well as full addresses and masks.
function abbreviated(full: string) {
  const last = full.slice(full.lastIndexOf('.') + 1)
  return [full, `.${last}`, last]
}

function lanFields(lan: string, need: number, start: number, prefix: number) {
  const ip = (n: number) => `198.51.100.${n}`
  const block = cidrBlock(ip(start), prefix)!
  const end = start + block.size - 1
  return [
    field(`${lan}: network/prefix`, abbreviated(`${block.network}/${prefix}`), 'Reserve two addresses, round the total up to a power of two, then align the start.', `For ${need} usable addresses, reserve at least ${need} + 2 = ${need + 2} addresses. The smallest block that fits has ${block.size} addresses (/${prefix}). It starts at .${start}, a multiple of ${block.size}.`),
    field(`${lan}: subnet mask`, abbreviated(formatIpv4(block.mask)), 'In the last mask octet, subtract the block size from 256.', `The first 24 mask bits are ones. The last octet is 256 − ${block.size} = ${256 - block.size}.`),
    field(`${lan}: broadcast`, abbreviated(block.last), 'The last address is the start plus the block size minus one.', `${start} + ${block.size} − 1 = ${end}. This address cannot be assigned to a host.`),
    field(`${lan}: first usable (gateway)`, abbreviated(ip(start + 1)), 'Skip the network address.', `The first usable address is one past .${start}: assign .${start + 1} to the gateway.`),
    field(`${lan}: last usable`, abbreviated(ip(end - 1)), 'Stop one before broadcast.', `The usable range is .${start + 1} through .${end - 1}, inclusive.`),
    field(`${lan}: example host`, abbreviated(ip(start + 2)), 'Use the second usable address, since the gateway took the first.', `One past the gateway is .${start + 2}, inside the usable range.`),
  ]
}

const pathAnswers = (nodes: string) => [' ', ' → ', '→', ' -> ', '->'].map(separator => nodes.replaceAll(' ', separator))

export const takeHomeCases: TakeHomeCase[] = [
  {
    id: 'take-home-sub-1', slides: '46–47', title: 'SUB-1 · Fit three LANs inside a /25',
    prompt: 'A branch office has 198.51.100.128/25. The left LAN needs 26 usable addresses, the right 50, and the bottom 6. Each count includes its gateway. Choose the smallest conventional subnet for each LAN. Place the largest first at the lowest available aligned address. Give the gateway the first usable address and a host the second. For addresses and masks, you can enter just the last octet. Include /prefix on each network.',
    fields: [
      field('Which LAN goes first? (left, right or bottom)', ['right', 'right LAN'], 'Compare the three usable-address demands.', 'Right needs 50 usable addresses. A 32-address block leaves only 30 usable, so right takes 64 addresses starting at .128. Left starts at .192, just past right’s broadcast. Bottom starts at .224, just past left’s broadcast.'),
      ...lanFields('Left', 26, 192, 27), ...lanFields('Right', 50, 128, 26), ...lanFields('Bottom', 6, 224, 29),
    ],
    exam: {
      prompt: 'Pack 198.51.100.128/25 from the low end, largest demand first. Left, right and bottom need 26, 50 and 6 usable addresses including gateways. For the bottom LAN, which last octets give the mask, first-host gateway and broadcast, in that order?',
      choices: ['248, 224, 231', '248, 225, 231', '248, 225, 230', '240, 225, 239'], answer: 1,
      explanation: 'Right takes .128–.191 (64 addresses), then left takes .192–.223 (32). Bottom needs 6 + 2 = 8 addresses: .224/29. The mask ends in 256 − 8 = 248, the gateway is .225 and broadcast is .231.',
    },
  },
  {
    id: 'take-home-nat-1', slides: '48–49', title: 'NAT-1 · Rebuild two mappings from packet captures',
    prompt: 'Two laptops send TCP requests to 198.51.100.20:80. The first request has source 10.0.0.1:3500 on the LAN and 138.76.29.7:52011 on the WAN. The second has source 10.0.0.3:3500 on the LAN and 138.76.29.7:52010 on the WAN. Both mappings stay active. Rebuild the table, then trace a reply addressed to public port 52010. Enter each endpoint as IP:port.',
    fields: [
      field('Public endpoint mapped to 10.0.0.1:3500', '138.76.29.7:52011', 'Use the WAN capture of the first request.', 'Match observations of the same request: 10.0.0.1:3500 → 138.76.29.7:52011.'),
      field('Public endpoint mapped to 10.0.0.3:3500', '138.76.29.7:52010', 'Use the WAN capture of the second request.', '10.0.0.3:3500 → 138.76.29.7:52010. The private ports match, but the public ports differ.'),
      field('Reply on WAN: source', '198.51.100.20:80', 'Who answers the HTTP request?', 'The web server sends the reply from its service port, 80.'),
      field('Reply on WAN: destination', '138.76.29.7:52010', 'Use the public IP and the destination port on the incoming reply.', 'Before translation the server addresses the NAT: 198.51.100.20:80 → 138.76.29.7:52010.'),
      field('Reply on LAN: source', '198.51.100.20:80', 'Which endpoint is unchanged on the way back?', 'Inbound NAT changes the destination; the server is still the source.'),
      field('Reply on LAN: destination', '10.0.0.3:3500', 'Look up the whole public endpoint, including its port.', '52010 selects the second mapping. The LAN sees 198.51.100.20:80 → 10.0.0.3:3500; laptop .3 receives the reply.'),
    ],
    exam: {
      prompt: 'Two TCP requests to 198.51.100.20:80 share private source port 3500. Captures pair 10.0.0.1 with public port 52011 and 10.0.0.3 with 52010. A reply reaches 138.76.29.7:52010 while both mappings are active. Which packet leaves the NAT on the LAN?',
      choices: ['198.51.100.20:80 → 10.0.0.1:3500', '138.76.29.7:52010 → 10.0.0.3:3500', '198.51.100.20:80 → 10.0.0.3:3500', '198.51.100.20:80 → 10.0.0.3:52010'], answer: 2,
      explanation: 'Public port 52010 belongs to .3. Restore both parts of the private destination, 10.0.0.3:3500. The source remains the server at port 80.',
    },
  },
  {
    id: 'take-home-ls-1', slides: '50–51', title: 'LS-1 · Reroute after a link fails', graphSource: 'v',
    prompt: 'Router v needs a forwarding entry for destination y. Use the intact graph first. For the second run remove only x–y, in both directions. Enter each path as router letters in order, separated by spaces. For the forwarding entry, give only the neighbor v sends to.',
    fields: [
      field('Intact: least-cost path', pathAnswers('v x y'), 'From v, compare reaching y through x with reaching it through w.', 'v → x → y costs 2 + 1. The alternative v → w → y costs 3 + 1.'),
      field('Intact: total cost', 3, 'Add the weights along the path, rather than counting links.', '2 + 1 = 3 is less than 4 via w.'),
      field('Intact: next hop at v for y', 'x', 'Read the path from its source and stop at the first neighbor.', 'The first link is v–x, so v forwards packets for y to x.'),
      field('After failure: least-cost path', pathAnswers('v w y'), 'Keep w–y; only x–y is unavailable.', 'v → w → y still works. Starting through x and then crossing to w takes a longer route.'),
      field('After failure: total cost', 4, 'Compare going straight to w with going through x to w.', 'Via w: 3 + 1 = 4. Via x then w: 2 + 3 + 1 = 6.'),
      field('After failure: next hop at v for y', 'w', 'Write the first router on the new route after v.', 'The destination stays y. Its entry at v changes from next hop x at cost 3 to next hop w at cost 4.'),
    ],
    exam: {
      prompt: 'For destination y, v can use v–x (2) or v–w (3). Both x–y and w–y cost 1; x–w costs 3. All links work both ways, and no other router gives a cheaper path in either run. What happens to v’s entry for y when x–y fails?',
      choices: ['Next hop x, cost 3 → next hop w, cost 4', 'Next hop x, cost 3 → next hop x, cost 6', 'Next hop y, cost 3 → next hop y, cost 4', 'Next hop w, cost 4 → unreachable'], answer: 0,
      explanation: 'Before the failure, 2 + 1 beats 3 + 1. Afterward, v can still send straight to w and then y for 4. Sending to x and detouring through w would cost 6.',
    },
  },
  {
    id: 'take-home-dv-1', slides: '52–53', title: 'DV-1 · Find the link cost where the next hop changes',
    prompt: 'Router a has two neighbors. Its link to b costs 8. Its link to d changes from 1 to k, where k ≥ 1. Both neighbors advertise a distance of 2 to f: b–e–f and d–e–f each use two unit-cost links. At what k do the routes tie? At k = 9, give a best path as space-separated letters. Why can the neighbors keep advertising 2?',
    fields: [
      field('Cost to f via b', 10, 'Pay for the first link to b, then add b’s advertisement.', 'The cost via b is 8 + 2 = 10 for every k.'),
      field('Cost to f via d = k + ___', 2, 'The first link costs k. What does d advertise for the rest?', 'The candidate via d is k + 2. Changing a–d does not change d–e or e–f.'),
      field('Value of k at the tie', 8, 'Set the two total costs equal.', 'Solve k + 2 = 10. At k = 8 both cost 10; neither next hop is uniquely best.'),
      field('Unique next hop below the tie (k ≥ 1)', 'd', 'Which total gets smaller as k decreases?', 'When 1 ≤ k < 8, k + 2 < 10. Choose d.'),
      field('Unique next hop above the tie, including k = 9', 'b', 'The route via b has a fixed cost.', 'For k > 8, 10 < k + 2. Choose b.'),
      field('Best cost at k = 9', 10, 'Compare the two candidates again with k set to 9.', 'Via d costs 9 + 2 = 11. Via b still costs 10.'),
      field('Best path at k = 9', pathAnswers('a b e f'), 'Start at a and follow the winning neighbor’s route through e.', 'a → b → e → f costs 8 + 1 + 1 = 10. Neither neighbor’s advertised path uses a–d, and raising that link’s cost cannot create a cheaper path.'),
    ],
    exam: {
      prompt: 'To reach f, a can pay 8 to b or k to d. Each neighbor advertises cost 2 via e without using a. At which k do the routes tie, and which next hop and total cost should a use when k rises to 9?',
      choices: ['Tie at 10; then b at cost 8', 'Tie at 8; then d at cost 11', 'Tie at 9; then either at cost 10', 'Tie at 8; then b at cost 10'], answer: 3,
      explanation: 'Set 8 + 2 = k + 2 to get k = 8. At 9, the two totals are 10 and 11. The route through b still costs 10 because neither advertised path crosses the changed link.',
    },
  },
  {
    id: 'take-home-alo-1', slides: '54–55', title: 'ALO-1 · Count successful slots for three senders',
    prompt: 'Three backlogged stations use slotted ALOHA. Each attempts independently with probability 1/4 per slot. A single sender delivers its 1,000-bit payload; two or more collide. One payload fills one slot at 10 Mb/s with no overhead. Give each probability as a fraction out of 64, then find the aggregate useful rate and the expected count of successful frames in 64 slots.',
    fields: [
      field('Idle slot probability', ['27/64', '27 / 64', '0.421875', '.421875'], 'All three must wait. What is each station’s probability of waiting?', '(3/4) × (3/4) × (3/4) = 27/64.'),
      field('Probability that exactly one sender succeeds', ['27/64', '27 / 64', '0.421875', '.421875'], 'Start with one named station sending and two waiting. How many stations could be the one?', 'One named sender succeeds with (1/4)(3/4)² = 9/64. The three possible sole senders give 3 × 9/64 = 27/64.'),
      field('Collision probability', ['10/64', '10 / 64', '5/32', '5 / 32', '0.15625', '.15625'], 'Idle, exactly one sender, and collision cover every slot.', '1 − 27/64 − 27/64 = 10/64. Count a collision slot once even when all three send.'),
      field('Aggregate useful rate (Mb/s, at least 3 decimal places)', 4.21875, 'Only successful slots deliver payload. Multiply their fraction by the line rate.', 'One slot takes 1,000 bits / 10,000,000 bits/s = 100 µs. The useful share of the 10 Mb/s line is (27/64) × 10 = 4.21875 Mb/s.', 0.0005),
      field('Expected successful frames in 64 slots', 27, 'Multiply the number of slots by the probability of success.', '64 × 27/64 = 27 frames on average. A particular set of 64 slots may deliver more or fewer.'),
    ],
    exam: {
      prompt: 'Three backlogged senders each try independently with probability 1/4 per slot. A 1,000-bit payload fills a slot at 10 Mb/s. With no overhead and no delivery on collision, what aggregate useful rate and expected number of successful frames per 64 slots follow?',
      choices: ['1.40625 Mb/s; 9 frames', '7.5 Mb/s; 48 frames', '4.21875 Mb/s; 27 frames', '1.5625 Mb/s; 10 frames'], answer: 2,
      explanation: 'A given sender succeeds with (1/4)(3/4)² = 9/64. Any of the three can be the only sender, so success occupies 27/64 of slots on average. Multiply by 10 Mb/s for the useful rate and by 64 for the expected frame count.',
    },
  },
  {
    id: 'take-home-mac-1', slides: '56–57', title: 'MAC-1 · Compare a token ring with fixed TDMA',
    prompt: 'Six stations share a 12 Mb/s line. Each payload is 1,200 bits. Fixed TDMA reserves one full-frame slot for every station. The token makes six handoffs per cycle at 20 µs each; a backlogged station sends one frame per visit, and an idle one sends none. Ignore guards, headers and other delays. First only stations 1, 3 and 4 have data; then all six do. Which schedule delivers more payload in each case? Round non-whole rates to at least two decimal places.',
    fields: [
      field('Time for one payload (µs)', 100, 'At 12 Mb/s, the line carries 12 bits per microsecond.', '1,200 bits / 12 bits per µs = 100 µs. TDMA reserves 6 × 100 = 600 µs per cycle at either load.'),
      field('Time for all token handoffs per cycle (µs)', 120, 'The token visits idle stations too.', '6 × 20 µs = 120 µs with no payload sent.'),
      field('Three active: token cycle time (µs)', 420, 'Add three payload times to all six handoffs.', '3 × 100 + 120 = 420 µs for 3,600 payload bits.'),
      field('Three active: token useful rate (Mb/s)', 8.57, 'Divide the delivered bits by the cycle time in microseconds.', '3,600 / 420 ≈ 8.57 bits/µs, or 8.57 Mb/s.', 0.005),
      field('Three active: TDMA useful rate (Mb/s)', 6, 'Half the reserved TDMA slots carry a payload.', '3,600 / 600 = 6 Mb/s. The token wins: its 120 µs of handoffs cost less than three unused 100 µs slots.'),
      field('Six active: token cycle time (µs)', 720, 'Count six frames and six handoffs.', '6 × 100 + 120 = 720 µs for 7,200 payload bits.'),
      field('Six active: token useful rate (Mb/s)', 10, 'Use the new payload count and cycle time.', '7,200 / 720 = 10 Mb/s. The token still spends 120 µs handing off.'),
      field('Six active: TDMA useful rate (Mb/s)', 12, 'Is any reserved payload slot now empty?', '7,200 / 600 = 12 Mb/s. TDMA wins at full load because every slot now carries a frame and there is no handoff overhead.'),
    ],
    exam: {
      prompt: 'Six stations share 12 Mb/s with 1,200-bit frames. A token cycle pays six 20 µs handoffs and carries one frame per active station. Fixed TDMA reserves six frame slots with no overhead. Which method has the higher aggregate useful rate with three active stations, then with all six?',
      choices: ['TDMA at 12 Mb/s; TDMA at 12 Mb/s', 'Token at about 8.57 Mb/s; TDMA at 12 Mb/s', 'Token at 10 Mb/s; token at 12 Mb/s', 'TDMA at 6 Mb/s; token at 10 Mb/s'], answer: 1,
      explanation: 'A frame takes 100 µs. With three active, token delivers 3,600 bits in 420 µs versus TDMA’s 600 µs. At full load TDMA delivers 7,200 bits in 600 µs (12 Mb/s); token needs 720 µs (10 Mb/s).',
    },
  },
]
