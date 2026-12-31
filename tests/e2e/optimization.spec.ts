import { expect, test } from '@playwright/test'

test('graphics presets, adaptive resolution and resource cleanup', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 844, height: 390 })
  const scripts: string[] = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname)
  })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-render-scale', '0.90')
  expect(scripts.some(path => /\/(quickPanel|tournamentPanel|careerPanel)-/.test(path))).toBe(false)

  await page.locator('#settings').click()
  await page.locator('#pref-quality').selectOption('Low')
  await page.locator('#pref-adaptive').check()
  await page.locator('#studioDialogClose').click()
  await expect(canvas).toHaveAttribute('data-quality', 'Low')

  await page.locator('#birds').click()
  await expect(page.locator('#rigReport')).not.toBeEmpty()
  await page.evaluate(async () => {
    const original = performance.now.bind(performance)
    let simulatedTime = original()
    performance.now = () => simulatedTime
    try {
      for (let i = 0; i < 40; i++) {
        simulatedTime += 50
        await new Promise(requestAnimationFrame)
      }
    } finally {
      performance.now = original
    }
  })
  const adaptiveScale = Number(await canvas.getAttribute('data-render-scale'))
  expect(adaptiveScale).toBeGreaterThanOrEqual(0.5)
  expect(adaptiveScale).toBeLessThan(0.72)
  await page.locator('#leaveStudio').click()

  await page.locator('#settings').click()
  await page.locator('#pref-adaptive').uncheck()
  await page.locator('#pref-quality').selectOption('High')
  await page.locator('#studioDialogClose').click()
  await expect(canvas).toHaveAttribute('data-render-scale', '1.00')
  await page.locator('#stats').click()
  await expect(page.locator('#metrics pre')).toContainText('frame p50/95/99 ms')
  await expect(page.locator('#metrics pre')).toContainText(/meshes\s+5/)
  await page.reload()
  await expect(canvas).toHaveAttribute('data-quality', 'High')
})
