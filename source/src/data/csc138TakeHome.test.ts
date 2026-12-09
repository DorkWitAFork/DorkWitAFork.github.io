import { describe, expect, it } from 'vitest'
import { dijkstraTrace, lectureGraph, nextHop } from '../lib/routingAlgorithms'
import { finalStudyTopics } from './csc138FinalGuide'
import { practiceFinalQuestions } from './csc138FinalReview'
import { takeHomeCases } from './csc138TakeHome'

const answersFor = (code: string) => takeHomeCases.find(item => item.id === `take-home-${code}`)!.fields.map(f => f.answers[0])

describe('CSC 138 take-home review slides', () => {
  it('keeps the six slide cases distinct from the guide variants and cites each slide pair on the scored final', () => {
    expect(takeHomeCases.map(item => item.slides)).toEqual(['46–47', '48–49', '50–51', '52–53', '54–55', '56–57'])
    const ids = [...finalStudyTopics.flatMap(t => t.drills.map(d => d.id)), ...takeHomeCases.map(item => item.id)]
    expect(new Set(ids).size).toBe(ids.length)
    for (const item of takeHomeCases) {
      const questions = practiceFinalQuestions.filter(q => q.id === `${item.id}-exam`)
      expect(questions).toHaveLength(1)
      expect(questions[0].explanation).toContain(`CSC138_Final_Review.pdf, slides ${item.slides}`)
    }
  })

  it('packs the smallest aligned blocks and assigns both ends of every usable range', () => {
    const fields = takeHomeCases[0].fields
    expect(fields[0].answers).toContain('right')
    let start = 128
    for (const [lan, need] of [['Right', 50], ['Left', 26], ['Bottom', 6]] as const) {
      const hostBits = Math.ceil(Math.log2(need + 2))
      const size = 2 ** hostBits
      expect(start % size).toBe(0)
      const last = start + size - 1
      const dotted = (n: number) => `198.51.100.${n}`
      const entries = Object.fromEntries(fields.filter(f => f.label.startsWith(`${lan}: `)).map(f => [f.label.split(': ')[1], f.answers[0]]))
      expect(entries).toEqual({ 'network/prefix': `${dotted(start)}/${32 - hostBits}`, 'subnet mask': `255.255.255.${256 - size}`, broadcast: dotted(last), 'first usable (gateway)': dotted(start + 1), 'last usable': dotted(last - 1), 'example host': dotted(start + 2) })
      start += size
    }
    expect(start).toBe(232)
  })

  it('restores the host selected by public port 52010 while keeping the server endpoint fixed', () => {
    const captures = new Map([['138.76.29.7:52011', '10.0.0.1:3500'], ['138.76.29.7:52010', '10.0.0.3:3500']])
    const [firstPublic, secondPublic, wanSrc, wanDst, lanSrc, lanDst] = answersFor('nat-1')
    expect([firstPublic, secondPublic]).toEqual([...captures.keys()])
    expect([wanSrc, wanDst]).toEqual(['198.51.100.20:80', '138.76.29.7:52010'])
    expect([lanSrc, lanDst]).toEqual([wanSrc, captures.get(wanDst)])
  })

  it('recovers both paths and forwarding entries from the slide topology', () => {
    const withoutXY = { ...lectureGraph, edges: lectureGraph.edges.filter(([a, b]) => !(a === 'x' && b === 'y' || a === 'y' && b === 'x')) }
    const keys = [lectureGraph, withoutXY].flatMap(graph => {
      const step = dijkstraTrace(graph, 'v').at(-1)!
      const path: string[] = []
      for (let node: string | null = 'y'; node !== null; node = step.predecessors[node]) path.unshift(node)
      return [path.join(' '), String(step.distances.y), nextHop(step, 'v', 'y')]
    })
    expect(answersFor('ls-1')).toEqual(keys)
  })

  it('treats a tie separately from a unique minimum and includes the cost of the first link', () => {
    const viaB = 8 + 1 + 1
    const viaD = (k: number) => k + 1 + 1
    const tie = viaB - viaD(0)
    const best = (k: number) => viaB < viaD(k) ? 'b' : viaB > viaD(k) ? 'd' : 'tie'
    expect(best(tie)).toBe('tie')
    expect(answersFor('dv-1')).toEqual([String(viaB), '2', String(tie), best(tie - 0.5), best(9), String(Math.min(viaB, viaD(9))), 'a b e f'])
  })

  it('counts idle, success and collision separately and converts successful slots to bit rate', () => {
    const [idle, success, collision, rate, frames] = answersFor('alo-1')
    const outcomes = [0, 0, 0]
    // One of four equally likely choices transmits at each of three stations.
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
      const senders = [a, b, c].filter(choice => choice === 0).length
      outcomes[Math.min(2, senders)]++
    }
    expect([idle, success, collision]).toEqual(outcomes.map(n => `${n}/64`))
    expect(Number(frames)).toBe(outcomes[1])
    expect(Number(rate)).toBe(outcomes[1] * 1_000 / (64 * (1_000 / 10)))
  })

  it('charges token handoffs at both loads and reserves all six TDMA slots', () => {
    const frame = 1_200 / 12, handoffs = 6 * 20
    const expected = [frame, handoffs, ...[3, 6].flatMap(active => {
      const cycle = active * frame + handoffs
      return [cycle, active * 1_200 / cycle, active * 1_200 / (6 * frame)]
    })]
    const fields = takeHomeCases.at(-1)!.fields
    expected.forEach((value, i) => expect(Math.abs(Number(fields[i].answers[0]) - value)).toBeLessThanOrEqual(fields[i].tolerance!))
  })
})
