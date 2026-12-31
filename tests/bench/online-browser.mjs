/* global process, console, document, performance, requestAnimationFrame */
import { chromium } from '@playwright/test'

const origin = process.env.FEATHER_BENCH_URL ?? 'http://127.0.0.1:4174'
const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
const samples = []
try {
  const contexts = await Promise.all([0, 1].map(() => browser.newContext({ viewport: { width: 844, height: 390 } })))
  const [a, b] = await Promise.all(contexts.map((context) => context.newPage()))
  for (const page of [a, b]) {
    await page.goto(origin)
    await page.locator('#onlineMultiplayer').click()
    await page.getByRole('button', { name: 'Find public match' }).waitFor()
    await page.getByRole('button', { name: 'Find public match' }).click()
  }
  await Promise.all([a, b].map((page) => page.getByRole('button', { name: 'Ready', exact: true }).click()))
  const phase = (page, name) => page.waitForFunction((p) => document.querySelector('#onlineMultiplayerPanel')?.dataset.phase === p, name)
  await Promise.all([phase(a, 'Toss'), phase(b, 'Toss')])
  const batter = await a.getByRole('button', { name: 'Choose to bat' }).isVisible() ? a : b
  const bowler = batter === a ? b : a
  await batter.getByRole('button', { name: 'Choose to bat' }).click()
  await phase(batter, 'Prepare')
  const frameSamples = [a, b].map((page) => page.evaluate(() => new Promise((resolve) => {
    const frames = []
    const start = performance.now()
    let last
    function tick(at) {
      if (last !== undefined) frames.push(at - last)
      last = at
      if (at - start >= 5000) resolve(frames)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })))
  await bowler.getByRole('button', { name: 'Start run-up' }).click()
  await bowler.waitForFunction(() => {
    const m = document.getElementById('onlineTiming')
    return m && !m.hidden && Number(m.dataset.delta) < 8
  })
  await bowler.getByRole('button', { name: 'Release ball' }).click()
  for (const frames of await Promise.all(frameSamples)) {
    const values = frames.sort((x, y) => x - y)
    const pick = (p) => +values[Math.min(values.length - 1, Math.floor(values.length * p))].toFixed(2)
    samples.push({ frames: frames.length, p50: pick(0.5), p95: pick(0.95), p99: pick(0.99) })
  }
  await a.getByRole('button', { name: 'Exit online' }).click()
  await a.getByRole('button', { name: 'Leave online' }).click()
  await a.locator('#stats').click()
  console.log(JSON.stringify({ samples, afterExit: await a.locator('#metrics pre').innerText() }))
  await Promise.all(contexts.map((context) => context.close()))
} finally {
  await browser.close()
}
