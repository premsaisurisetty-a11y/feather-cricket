import { test, expect } from '@playwright/test'

test('Quick Match • play both innings, review, rematch and return to drills', async ({ page }, info) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const touch = info.project.name === 'touch'
  const press = (id: string) => (touch ? page.tap('#' + id) : page.click('#' + id))
  await press('quick')
  await page.selectOption('#format', 'Super Over')
  await page.selectOption('#difficulty', 'Easy')
  await page.selectOption('#running', 'Manual')
  await page.selectOption('#fielding', 'Manual')
  await press('toss')
  await press('batFirst')
  await expect(page.locator('#shot option')).toHaveCount(14)
  await page.evaluate(() => {
    const t = performance.now()
    performance.now = () => t
  })
  // Advance only wall time. Observe the same phase and meter that drive the HUD.
  const until = (mode: string) =>
    page.evaluate(async (mode) => {
      const phase = () => document.getElementById('match')!.dataset.phase
      const meter = () => parseFloat(document.querySelector<HTMLElement>('#window i')!.style.left)
      let t = performance.now()
      performance.now = () => t
      for (let n = 0; n < 200; n++) {
        const current = phase()!
        if (mode === 'end' && ['Break', 'Review', 'Result'].includes(current)) return current
        if (
          mode === 'release' &&
          current === 'Run-up' &&
          !document.getElementById('window')!.hidden &&
          meter() >= 49
        )
          return current
        if (mode === 'swing' && current === 'Batting' && meter() >= 49) return current
        if (current === mode) return current
        const fine =
          (mode === 'swing' && current === 'Batting') ||
          (mode === 'release' && !document.getElementById('window')!.hidden)
        t += ((fine ? 2 : 15) * 1000) / 120
        await new Promise(requestAnimationFrame)
      }
      throw Error(
        mode + ' timed out in ' + phase() + ' ' + document.getElementById('playInfo')!.innerText
      )
    }, mode)
  await press('go')
  await press('pause')
  await expect(page.locator('dialog')).toBeVisible()
  await press('action')
  await press('card')
  await expect(page.locator('#matchCard')).toBeVisible()
  await press('backCard')
  await until('swing')
  await press('go')
  await expect(page.locator('#playInfo')).toContainText('Perfect')
  await until('Fielding')
  await press('run')
  await expect(page.locator('#playInfo')).toContainText('1 queued')
  await press('cancelRun')
  await press('run')
  let stage = await until('end')
  for (let i = 0; stage === 'Review' && i < 12; i++) {
    await press('go')
    await press('go')
    stage = await until('end')
  }
  expect(stage).toBe('Break')
  await press('go')
  await expect(page.locator('#chase')).toContainText('Target')
  await expect(page.locator('#ballType option')).toHaveCount(12)
  await page.selectOption('#formation', 'Defensive')
  await press('setField')
  await page.selectOption('#fielder', { index: 1 })
  if (touch) await page.tap('#fieldMap', { position: { x: 50, y: 90 } })
  else await page.click('#fieldMap', { position: { x: 50, y: 90 } })
  await expect(page.locator('#placementHint')).toContainText('Outside')
  await press('doneField')
  for (let i = 0; i < 14; i++) {
    await press('go')
    await until('release')
    await press('go')
    if (!i) {
      await press('end')
      await press('catch')
      await press('fieldDive')
      await press('throw')
      await expect(page.locator('#throw')).toHaveText('Queued')
      await expect(page.locator('#end')).toHaveText('Striker')
    }
    stage = await until('end')
    if (stage === 'Result') break
    await press('go')
  }
  expect(stage).toBe('Result')
  await press('go')
  await expect(page.locator('#cards h3')).toHaveCount(2)
  await expect(page.locator('#cardTitle')).toHaveText(/won|tied/)
  await press('again')
  await expect(page.locator('#matchSetup')).toBeVisible()
  await press('toss')
  await press('leave')
  for (const id of ['batting', 'bowling']) {
    await press(id)
    await press(id)
  }
  await press('stats')
  await expect(page.locator('pre')).toContainText(/meshes\s+5/)
  expect(errors).toEqual([])
})
