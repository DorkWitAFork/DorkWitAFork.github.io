// @vitest-environment node
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { routeFromHash } from './router'

const html = readFileSync(new URL('../../../csc138/index.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]

describe('published CSC 138 redirect', () => {
  const views = ['dashboard', 'roadmap', 'chapter1', 'chapter2', 'chapter3', 'chapter4', 'chapter5', 'chapter6', 'chapter7', 'practice', 'reference', 'midterm', 'final']
  for (const view of views) {
    it.each([`#/${view}`, `#${view}`, `#/${view}/detail`, `#/student/csc138/${view}`])('preserves %s', hash => {
      let destination = ''
      runInNewContext(script, { window: { location: { hash, search: '?from=bookmark', replace: (url: string) => { destination = url } } } })
      expect(destination).toBe(`/?from=bookmark#/student/csc138/${view}`)
      expect(routeFromHash(new URL(destination, 'https://example.com').hash)).toEqual({ section: 'course', course: 'csc138', view })
    })
  }

  describe.each(['chapter2', 'chapter3', 'chapter4', 'chapter5', 'chapter6', 'chapter7'])('%s context', chapter => {
    it.each(['practice', 'reference'])('preserves %s bookmarks and query strings', view => {
      let destination = ''
      const hash = `#/student/csc138/${view}/${chapter}`
      runInNewContext(script, { window: { location: { hash, search: '?saved=1', replace: (url: string) => { destination = url } } } })
      expect(destination).toBe(`/?saved=1${hash}`)
      expect(routeFromHash(new URL(destination, 'https://example.com').hash)).toEqual({ section: 'course', course: 'csc138', view, chapter })
    })
  })

  it.each(['', '#/', '#/unknown'])('defaults %s to dashboard', hash => {
    let destination = ''
    runInNewContext(script, { window: { location: { hash, search: '', replace: (url: string) => { destination = url } } } })
    expect(destination).toBe('/#/student/csc138/dashboard')
  })
})
