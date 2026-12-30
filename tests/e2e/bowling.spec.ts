import { test, expect } from '@playwright/test'
import { centreTick, runTicks } from '../../src/core/bowling'

test('bowling • aim, pause, time a release, review and switch modes', async ({ page }, info) => {
  const touch = info.project.name === 'touch'
  const press = (id: string) => (touch ? page.locator(id).tap() : page.locator(id).click())
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await press('#bowling')
  const stage = async (name: string) =>
    expect(page.locator('#drill')).toHaveAttribute('data-state', name)
  await stage('DELIVERY_SELECTION')
  await expect(page.locator('#variation option')).toHaveCount(12)
  await page.selectOption('#variation', 'Short-length delivery')
  await press('#guide')
  await expect(page.locator('#guide')).toHaveText('Guide off')
  const size = page.viewportSize()!
  const x = Math.round(size.width / 2),
    y = Math.round(size.height / 2)
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await stage('TARGET_SELECTION')
  await expect(page.locator('#marks')).toContainText('0.00 / -3.30')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('w')
  await expect(page.locator('#marks')).toContainText('0.10 / -3.55')
  await page.keyboard.press('7')
  await expect(page.locator('#variation')).toHaveValue('Yorker')
  await page.screenshot({ path: info.outputPath('target.png') })
  await press('#execute')
  await stage('POWER_SELECTION')
  const range = (await page.locator('#strength').boundingBox())!
  const px = range.x + range.width * 0.6,
    py = range.y + range.height * 0.5
  if (touch) await page.touchscreen.tap(px, py)
  else await page.mouse.click(px, py)
  expect(Number(await page.locator('#strength').inputValue())).toBeLessThan(70)
  await page.evaluate(() => {
    const now = performance.now()
    performance.now = () => now
  })
  async function ticks(n: number) {
    await page.evaluate(async (count) => {
      let now = performance.now()
      performance.now = () => now
      do {
        const step = Math.min(12, count)
        now += (step * 1000) / 120
        count -= step
        await new Promise(requestAnimationFrame)
      } while (count > 0)
    }, n)
  }
  const play = () => (touch ? press('#execute') : page.keyboard.press('Space'))
  await play()
  await ticks(runTicks)
  await stage('RELEASE_WINDOW')
  await press('#pause')
  await ticks(120)
  await press('#action')
  await ticks(0)
  await page.evaluate(async (center) => {
    const marker = document.querySelector<HTMLElement>('#release i')!
    let now = performance.now()
    performance.now = () => now
    for (let i = 0; i <= center; i++) {
      const remaining = center - Math.round(parseFloat(marker.style.left) * center / 50)
      if (remaining <= 0) return
      now += Math.min(remaining, 8) * 1000 / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Release marker did not reach the centre')
  }, centreTick)
  await play()
  await stage('BALL_RELEASED')
  await expect(page.locator('#message')).toContainText('Perfect')
  await ticks(36)
  await stage('BALL_IN_FLIGHT')
  await ticks(200)
  await stage('READY_FOR_NEXT_DELIVERY')
  await expect(page.locator('#message')).toContainText('Wicket contact')
  await expect(page.locator('#marks')).toContainText('Actual')
  await expect(page.locator('#summary')).toContainText('1 ball · 1 perfect')
  await expect(page.locator('#energy')).not.toHaveText('100%')
  await press('#scorecard summary')
  await expect(page.locator('#history li')).toContainText('Yorker')
  await page.screenshot({ path: info.outputPath('feedback.png') })
  await play()
  await stage('DELIVERY_SELECTION')
  await press('#restart')
  await expect(page.locator('#energy')).toHaveText('100%')
  await expect(page.locator('#history li')).toHaveCount(0)
  await press('#bowling')
  await press('#batting')
  await expect(page.locator('#swing')).toHaveText('Bowl · Space')
  await press('#batting')
  for (let i = 0; i < 3; i++) {
    await press('#bowling')
    await press('#execute')
    await press('#bowling')
  }
  await press('#stats')
  await expect(page.locator('pre')).toContainText(/scenes\s+1\s+assets\s+1\s+meshes\s+5\s+materials\s+1/)
  expect(errors).toEqual([])
})

test('complete a pointer-only overarm delivery after dragging the target', async ({ page }, info) => {
  const touch = info.project.name === 'touch'
  const tap = (id: string) => (touch ? page.locator(id).tap() : page.locator(id).click())
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await tap('#bowling')
  await page.selectOption('#variation', 'Leg-spin')
  const { width, height } = page.viewportSize()!
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    for (const type of ['touchStart', 'touchMove', 'touchEnd'] as const) {
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' ? [] : [{ x: width / 2, y: height / 2 - (type === 'touchMove' ? 50 : 0) }]
      })
    }
  } else {
    await page.mouse.move(width / 2, height / 2)
    await page.mouse.down()
    await page.mouse.move(width / 2, height / 2 - 50)
    await page.mouse.up()
  }
  await expect(page.locator('#execute')).toHaveText('Lock target')
  await expect(page.locator('#marks')).not.toContainText('-3.30')
  await tap('#execute')
  await tap('#execute')
  // Hold the simulated time after Release appears while Playwright dispatches the real pointer input.
  await page.waitForFunction(() => {
    if (document.querySelector('#execute')?.textContent !== 'Release') return false
    const at = performance.now()
    performance.now = () => at
    return true
  })
  const release = page.getByRole('button', { name: 'Release', exact: true })
  if (touch) await release.tap()
  else await release.click()
  await page.evaluate(() => Reflect.deleteProperty(performance, 'now'))
  await expect(page.locator('#execute')).toHaveText('Next ball')
  await expect(page.locator('#history li')).toContainText('Leg-spin')
  await expect(page.locator('#marks')).toContainText('Actual')
})
