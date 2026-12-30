import { test, expect } from '@playwright/test'

test('batting practice • time a six, pause, miss and return to inspection', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const touch = info.project.name === 'touch'
  const press = async (id: string) => (touch ? page.locator(id).tap() : page.locator(id).click())
  const play = () => (touch ? press('#swing') : page.keyboard.press('Space'))
  await press('#batting')
  await expect(page.locator('#stroke option')).toHaveCount(14)
  if (touch) await page.selectOption('#stroke', 'Lofted drive')
  else await page.keyboard.press('w')
  await expect(page.locator('#aim')).toHaveText('8°')
  // Control only elapsed time. Run the production engine, real inputs and render loop.
  await page.evaluate(() => {
    const now = performance.now()
    performance.now = () => now
  })
  async function ticks(count: number) {
    await page.evaluate(async (n) => {
      let time = performance.now()
      performance.now = () => time
      while (n > 0) {
        const step = Math.min(n, 12)
        time += (step * 1000) / 120
        n -= step
        await new Promise(requestAnimationFrame)
      }
    }, count)
  }
  async function toContact() {
    await page.evaluate(async () => {
      const marker = document.querySelector<HTMLElement>('#meter i')!
      let now = performance.now()
      performance.now = () => now
      for (let frame = 0; frame < 120; frame++) {
        const remaining = 72 - parseFloat(marker.style.left)
        if (remaining <= 0) return
        now += Math.min(8, remaining) * 1000 / 120
        await new Promise(requestAnimationFrame)
      }
      throw Error('Batting marker did not reach contact')
    })
  }
  await play()
  await ticks(24)
  await press('#pause')
  await ticks(60)
  await press('#action')
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await toContact()
  await play()
  const feedback = page.locator('#outcome')
  await expect(feedback).toHaveText('Perfect')
  await ticks(36)
  await expect(feedback).toContainText('Lofted')
  await page.screenshot({ path: info.outputPath('hit.png') })
  await ticks(420)
  await expect(feedback).toHaveText('Perfect · Lofted · Six')
  await play()
  await play()
  await ticks(160)
  await expect(feedback).toContainText('Too Early · Miss')
  if (touch) await page.selectOption('#stroke', 'Defensive block')
  else await page.keyboard.press('s')
  await play()
  await toContact()
  await play()
  await ticks(360)
  await expect(feedback).toHaveText('Perfect · Block · Stopped')
  await press('#batting')
  await press('#stats')
  await expect(page.locator('pre')).toContainText(/meshes\s+5/)
  expect(errors).toEqual([])
})
