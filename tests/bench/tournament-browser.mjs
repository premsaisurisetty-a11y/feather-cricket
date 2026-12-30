/* global console, document, performance, requestAnimationFrame, PerformanceObserver */
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const cdp = await page.context().newCDPSession(page)
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    return (await cdp.send('Runtime.getHeapUsage')).usedSize
  }
  page.on('pageerror', (error) => console.error(error))
  await page.goto('http://127.0.0.1:4175')
  await page.waitForSelector('#name:not(:empty)')
  const before = await heap()
  await page.click('#tournaments')
  await page.click('[data-mode=league]')
  const setup = await page.evaluate(async () => {
    const start = performance.now()
    document.querySelector('[data-action=start]').click()
    await new Promise(requestAnimationFrame)
    return performance.now() - start
  })
  await page.locator('#tournamentDelegate').check()
  const batch = await page.evaluate(async () => {
    const start = performance.now()
    const times = []
    let prior = start
    const long = []
    const observer = new PerformanceObserver((list) => long.push(...list.getEntries().map((e) => e.duration)))
    observer.observe({ type: 'longtask', buffered: false })
    document.querySelector('[data-action=batch]').click()
    while (!document.querySelector('.competitionTrophy')) {
      if (performance.now() - start > 90000) throw Error('League batch timed out')
      await new Promise(requestAnimationFrame)
      const now = performance.now()
      times.push(now - prior)
      prior = now
    }
    observer.disconnect()
    times.sort((a, b) => a - b)
    const percentile = (level) => times[Math.min(times.length - 1, Math.floor(times.length * level))]
    return { ms: performance.now() - start, samples: times.length, p50: percentile(.5), p95: percentile(.95),
      max: times.at(-1), longTasks: long.length, longestTask: Math.max(0, ...long) }
  })
  const completed = await heap()
  await page.click('[data-action=exit]')
  await page.click('#stats')
  await page.waitForFunction(() => /meshes\s+5/.test(document.querySelector('#metrics pre').textContent))
  const resources = await page.locator('#metrics pre').innerText()
  const retainedSeason = await heap()
  await page.click('#tournaments')
  await page.click('[data-mode=league]')
  await page.getByText('Restart competition', { exact: true }).click()
  await page.click('[data-action=restart]')
  await page.click('[data-action=exit]')
  const afterRestart = await heap()
  console.log(JSON.stringify({ setup, batch, before, completed, retainedSeason, afterRestart, resources }))
} finally {
  await browser.close()
}
