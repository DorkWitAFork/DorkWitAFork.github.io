import { lazy, useEffect, type ComponentType } from 'react'

// A normal reload can reuse a cached, empty HTTP 200 for the course or one of its imports.
async function reloadCourse(signal?: AbortSignal) {
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  const emptyScripts = resources.filter(r => r.responseStatus === 200 && r.decodedBodySize === 0 &&
    r.name.startsWith(`${location.origin}/assets/`) && r.name.endsWith('.js'))
  await Promise.allSettled(emptyScripts.map(async ({ name }) => {
    const response = await fetch(name, { cache: 'reload', signal: AbortSignal.timeout(5000) })
    await response.arrayBuffer()
  }))
  if (!signal?.aborted) window.location.reload()
}

function CourseLoadError() {
  useEffect(() => {
    // Retry once on a fresh navigation, never on the resulting reload.
    const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (navigation?.type !== 'navigate' || !navigator.onLine) return
    const controller = new AbortController()
    void reloadCourse(controller.signal)
    return () => controller.abort()
  }, [])
  return <section><p role="alert">Could not load this course page. Try a hard refresh (Ctrl+Shift+R or Cmd+Shift+R).</p><button onClick={() => reloadCourse()}>Reload the page</button> <a href="#/student">All study guides</a></section>
}

export function lazyCourseView<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(async () => {
    const course = await load().catch(() => null)
    // A zero-byte HTTP 200 is a valid JS module, but has no component for React to render.
    return course?.default ? course : { default: CourseLoadError }
  })
}
