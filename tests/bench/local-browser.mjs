/* global console, document, requestAnimationFrame, performance, process */
import { chromium } from '@playwright/test'

const origin = process.env.FEATHER_BENCH_URL ?? 'http://127.0.0.1:4175'
const matches = Number(process.env.FEATHER_BENCH_MATCHES ?? 3)
if (!Number.isInteger(matches) || matches < 1 || matches > 20)
  throw Error('FEATHER_BENCH_MATCHES must be an integer from 1 through 20')

const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const cdp = await page.context().newCDPSession(page)
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    return (await cdp.send('Runtime.getHeapUsage')).usedSize
  }
  await page.goto(origin)
  await page.waitForSelector('#name:not(:empty)')
  const idleBytes = await heap()
  const idleDOM = await cdp.send('Memory.getDOMCounters')
  await page.click('#localMultiplayer')
  await page.selectOption('#localMode', 'keyboard')
  await page.click('#localSetup button[type=submit]')
  const results = []
  for (let sample = 0; sample < matches; sample++) {
    await page.click('[data-local=bat]')
    const frames = await page.evaluate(async () => {
      const root = document.getElementById('localMultiplayerPanel')
      const actual = performance.now.bind(performance)
      let fake = actual()
      performance.now = () => fake
      const run = (seat, command) => {
        const b = root.querySelector(`#localSeat${seat} [data-command=${command}]:not([hidden])`)
        if (b && !b.disabled && !b.closest('[hidden]')) b.click()
      }
      const frameIntervals = []
      const started = actual()
      let last = started
      while (root.dataset.phase !== 'Result' && actual() - started < 110000) {
        const phase = root.dataset.phase
        const bat = root.querySelector('#localRole0').textContent.startsWith('Batting') ? 0 : 1
        const field = 1 - bat
        const release = parseFloat(root.querySelector('#localRelease i').style.left)
        if (phase === 'Prepare' || phase === 'Review' || (phase === 'Run-up' && release >= 49)) run(field, 'play')
        else if (phase === 'Break') run(bat, 'play')
        else if (phase === 'Fielding') run(field, 'throw')
        fake += 1000 * (phase === 'Run-up' && release >= 40 ? 2 : 16) / 120
        await new Promise(requestAnimationFrame)
        const now = actual()
        if (['Run-up', 'Batting', 'Fielding'].includes(phase)) frameIntervals.push(now - last)
        last = now
      }
      performance.now = actual
      if (root.dataset.phase !== 'Result') throw Error('Local match stalled')
      frameIntervals.sort((a, b) => a - b)
      const pct = (p) => frameIntervals[Math.floor((frameIntervals.length - 1) * p)]
      return { samples: frameIntervals.length, p50: pct(.5), p95: pct(.95), p99: pct(.99), durationMs: actual() - started }
    })
    await page.click('[data-local=scorecard]')
    await page.evaluate(() => document.getElementById('stats').click())
    await page.waitForFunction(() => /replay bytes\s+\d+/.test(document.querySelector('#metrics pre').textContent))
    const snapshot = await page.locator('#metrics pre').innerText()
    results.push({
      ...frames, heap: await heap(), dom: await cdp.send('Memory.getDOMCounters'), highlights: await page.locator('#localCard [data-replay]').count(),
      meshes: Number(snapshot.match(/meshes\s+(\d+)/)?.[1]), replayBytes: Number(snapshot.match(/replay bytes\s+(\d+)/)?.[1]) })
    await page.evaluate(() => document.getElementById('stats').click())
    if (sample + 1 < matches) await page.click('[data-local=rematch]')
  }
  await page.click('#localCard [data-local=exit]')
  await page.click('[data-local=confirmExit]')
  await page.click('#stats')
  await page.waitForFunction(() => /meshes\s+5/.test(document.querySelector('#metrics pre').textContent))
  const resources = await page.locator('#metrics pre').innerText()
  console.log(JSON.stringify({ idleBytes, results, exitBytes: await heap(), idleDOM, exitDOM: await cdp.send('Memory.getDOMCounters'), resources }))
} finally {
  await browser.close()
}
