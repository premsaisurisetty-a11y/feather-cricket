import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('records an active local benchmark and exports the JSON from diagnostics', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await expect(page.locator('#metrics')).toBeHidden()
  await page.locator('#stats').click()
  await page.locator('#benchStart').click()
  await expect(page.locator('#benchStatus')).toHaveText('Recording active play')
  await page.keyboard.press('i')
  await page.locator('#batting').click()
  await page.locator('#swing').click()
  await expect(page.locator('#meter')).toBeVisible()
  await page.locator('#batting').click()
  await page.keyboard.press('i')
  await page.locator('#benchStop').click()
  await page.getByText('Benchmark results', { exact: true }).click()
  await expect(page.locator('.benchmark-summary')).toContainText('p50/95/99 ms')
  const downloaded = page.waitForEvent('download')
  await page.locator('#benchExport').click()
  const download = await downloaded
  expect(download.suggestedFilename()).toBe('feather-performance.json')
  const data = JSON.parse(await readFile((await download.path())!, 'utf8'))
  expect(data).toMatchObject({
    version: 1,
    preset: 'Standard',
    startupMs: expect.any(Number),
    sampling: { durationMs: expect.any(Number), longFrames: expect.any(Object) },
    framebuffer: { width: expect.any(Number), height: expect.any(Number) },
    resources: { scenes: 1 }
  })
  expect(data.sampling.intervalSamples).toBeGreaterThan(0)
})
