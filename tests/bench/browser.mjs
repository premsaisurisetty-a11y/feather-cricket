/* global console, document, requestAnimationFrame, performance */
import { chromium } from '@playwright/test'
const b = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 844, height: 390 } })
const c = await p.context().newCDPSession(p)
p.on('pageerror', console.error)
await p.goto('http://127.0.0.1:4175')
await p.waitForSelector('#name:not(:empty)')
const measure = async (label) => {
  await c.send('HeapProfiler.collectGarbage')
  const heap = await c.send('Runtime.getHeapUsage')
  await p.keyboard.press('i')
  await p.waitForTimeout(300)
  console.log(label, heap.usedSize, await p.innerText('pre'))
  await p.keyboard.press('i')
}
await measure('start')
await p.click('#birds')
for (let k = 0; k < 12; k++) {
  await p.selectOption('#species', { index: k })
  await p.waitForTimeout(400)
  console.log(k, await p.innerText('#rigReport'))
}
await measure('showcase')
await p.click('#leaveStudio')
await p.click('#quick')
await p.selectOption('#format', 'Super Over')
for (let i = 0; i < 3; i++) {
  await p.click('#toss')
  await p.locator('#batFirst:visible,#acceptToss:visible').click()
  const data = await p.evaluate(async () => {
    const go = document.querySelector('#go'),
      root = document.querySelector('#match')
    const start = performance.now()
    let frames = 0,
      balls = 0,
      flight = 0,
      elapsed = 0
    while (root.dataset.phase !== 'Result' && performance.now() - start < 120000) {
      const phase = root.dataset.phase
      const visible = !document.getElementById('window').hidden
      const mark = parseFloat(document.querySelector('#window i').style.left)
      if (phase === 'Prepare') balls++
      if (
        ['Prepare', 'Review', 'Break'].includes(phase) ||
        (visible && mark >= 44 && !go.hidden && !go.disabled)
      )
        go.click()
      const t = performance.now()
      await new Promise(requestAnimationFrame)
      if (['Fielding', 'Run-up', 'Batting'].includes(phase)) {
        flight++
        elapsed += performance.now() - t
      }
      frames++
    }
    if (root.dataset.phase !== 'Result') throw Error('Match timeout')
    return {
      frames,
      ms: performance.now() - start,
      balls,
      flight,
      elapsed,
      result: document.querySelector('#playInfo').textContent
    }
  })
  console.log(i + 1, data)
  await measure('end' + i)
  if (i < 2) {
    await p.click('#go')
    await p.click('#again')
  }
}
await p.click('#leave')
await p.waitForTimeout(500)
await measure('exit')
await b.close()
