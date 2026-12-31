/* global document, window, performance, requestAnimationFrame, console, process, WebGL2RenderingContext, URL */
import { chromium } from '@playwright/test'

const origin = process.env.FEATHER_BENCH_URL ?? 'http://127.0.0.1:4175'
const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
function percentiles(values) {
  const sorted = values.slice().sort((a, b) => a - b)
  return [0.5, 0.95, 0.99].map((p) => sorted[Math.ceil(sorted.length * p) - 1]?.toFixed(2))
}
try {
  console.log(JSON.stringify({ browser: browser.version(), viewport: [844, 390], renderer: 'SwiftShader', seed: 12345 }))
  for (let repetition = 0; repetition < 3; repetition++) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Performance.enable', { timeDomain: 'timeTicks' })
    await page.addInitScript(() => {
      const random = window.crypto.getRandomValues.bind(window.crypto)
      window.crypto.getRandomValues = (values) => {
        if (values instanceof Uint32Array && values.length === 1) { values[0] = 12345; return values }
        return random(values)
      }
      let triangles = 0, high = 0
      const gl = WebGL2RenderingContext.prototype
      const drawElements = gl.drawElements
      gl.drawElements = function (mode, count, type, offset) {
        if (mode === this.TRIANGLES) triangles += count / 3
        return drawElements.call(this, mode, count, type, offset)
      }
      function frame() {
        high = Math.max(high, triangles)
        triangles = 0
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
      window.featherBenchmark = { triangles: () => high }
    })
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(k => [k.name, k.value]))
    const startup = async (cold) => {
      const before = await metrics()
      const start = performance.now()
      await page.goto(origin)
      await page.locator('#name:not(:empty)').waitFor()
      await page.locator('#quick').click({ trial: true })
      const elapsed = performance.now() - start
      const after = await metrics()
      const entries = await page.evaluate(() => ['navigation', 'resource'].flatMap(kind =>
        performance.getEntriesByType(kind).filter(r => r.name.startsWith(window.location.origin)).map(r =>
          ({ path: new URL(r.name).pathname, encoded: r.encodedBodySize, transfer: r.transferSize }))))
      return { cold, elapsed, scriptMs: (after.ScriptDuration - before.ScriptDuration) * 1000, entries }
    }
    const cold = await startup(true)
    const warm = await startup(false)
    const start = performance.now()
    await page.click('#quick')
    await page.selectOption('#format', 'Super Over')
    await page.selectOption('#difficulty', 'Easy')
    await page.click('#toss')
    await page.locator('#batFirst:visible,#acceptToss:visible').click()
    await page.locator('#go').waitFor()
    const matchMs = performance.now() - start
    await page.click('#stats').catch(() => page.keyboard.press('i'))
    const measurements = await page.evaluate(async () => {
      const go = document.querySelector('#go')
      const root = document.querySelector('#match')
      const meter = document.querySelector('#window i')
      let last = performance.now()
      const start = last
      const elapsed = []
      while (last - start < 6500) {
        const phase = root.dataset.phase
        if (phase === 'Prepare' || phase === 'Review' || phase === 'Break' ||
            (!document.querySelector('#window').hidden && parseFloat(meter.style.left) >= 45 &&
              !go.disabled && !go.hidden)) go.click()
        const at = await new Promise(requestAnimationFrame)
        if (['Run-up', 'Batting', 'Fielding'].includes(phase)) elapsed.push(at - last)
        last = at
      }
      return { elapsed, metrics: document.querySelector('#metrics pre').textContent,
        triangles: window.featherBenchmark.triangles() }
    })
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize
    await page.locator('#leave').click()
    await cdp.send('HeapProfiler.collectGarbage')
    const afterExit = (await cdp.send('Runtime.getHeapUsage')).usedSize
    console.log(JSON.stringify({ repetition, cold, warm, matchMs, heap, afterExit, ...measurements,
      fps: 1000 * measurements.elapsed.length / measurements.elapsed.reduce((s, v) => s + v, 0),
      p50p95p99: percentiles(measurements.elapsed) }))
    await ctx.close()
  }
} finally {
  await browser.close()
}
