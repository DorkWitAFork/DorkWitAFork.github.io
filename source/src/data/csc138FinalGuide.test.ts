import { describe, expect, it } from 'vitest'
import { finalStudyTopics } from './csc138FinalGuide'
import { practiceFinalQuestions } from './csc138FinalReview'

describe('CSC 138 final study guide', () => {
  it('covers the instructor’s twelve pages and all referenced problem families', () => {
    const pages = Array.from({ length: 12 }, (_, i) => i + 1)
    expect(finalStudyTopics.map(topic => topic.page)).toEqual(pages)
    const references = `TCP-1 SUB-1 SUB-2 NAT-1 NAT-2 IP6-1 IP6-2 SDN-1 SDN-2 LS-1 LS-2 DV-1 DV-2 CRC-1 ALO-1 ALO-2 MAC-1 MAC-2 LAN-1 RAD-1 LOSS-1 LOSS-2 MP-1 MP-2`.split(' ')
    expect(finalStudyTopics.flatMap(topic => topic.drills.map(drill => drill.id))).toEqual(references)
    expect(practiceFinalQuestions).toHaveLength(30)
    for (const page of pages) expect(practiceFinalQuestions.filter(q => 'page' in q && q.page === page)).toHaveLength(2)
  })

  it('grades CRC using a divisible transmitted word and the actual received (unpadded) word', () => {
    const fields = finalStudyTopics.flatMap(t => t.drills).find(d => d.id === 'CRC-1')!.fields
    const [padded, check, word, damagedRemainder] = fields.map(f => f.answers[0])
    function divide(bits: string) {
      let n = parseInt(bits, 2)
      while (n >= 8) n ^= 0b1101 << (Math.floor(Math.log2(n)) - 3)
      return n.toString(2).padStart(3, '0')
    }
    expect(padded).toBe('10101000')
    expect(divide(padded)).toBe(check)
    expect(word).toBe('10101' + check)
    expect(divide(word)).toBe('000')
    expect(divide((parseInt(word, 2) ^ 1).toString(2))).toBe(damagedRemainder)
    expect(fields.every(f => f.tolerance === undefined)).toBe(true)
  })

  it('accepts the independently computed unrounded radio and ALOHA results', () => {
    const drills = finalStudyTopics.flatMap(topic => topic.drills)
    const expected: Array<[string, number[]]> = [
      ['ALO-2', [8/8, 3/(8 * 0.002), Math.exp(-2), Math.exp(-1)]],
      ['LOSS-1', [24 * (5/10) ** 3, 10 * Math.log10(8), Math.log2(1 + 3/1)]],
      ['MP-2', [3+2, (3+2)**2/3**2, (3-2)**2/3**2]],
    ]
    for (const [id, calculated] of expected) {
      const fields = drills.find(drill => drill.id === id)!.fields
      calculated.forEach((value, i) => expect(Math.abs(value - Number(fields[i].answers[0]))).toBeLessThanOrEqual(fields[i].tolerance!))
    }
  })
})
