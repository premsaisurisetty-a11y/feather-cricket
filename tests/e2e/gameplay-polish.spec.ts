import { expect, test } from '@playwright/test'

test('directional practice controls respect the dead zone, left hand and cleanup', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await page.locator('#batting').click()
  async function gesture(dx: number, dy: number) {
    const y = 180, x = 300
    if (info.project.name === 'touch') {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y + dy)
      await page.mouse.up()
    }
  }
  await gesture(7, 4)
  await expect(page.locator('#aim')).toHaveText('0°')
  await gesture(76, 2)
  await expect(page.locator('#aim')).toHaveText('20°')
  await gesture(0, -65)
  await expect(page.locator('#stroke')).toHaveValue('Lofted drive')
  await expect(page.locator('#aim')).toHaveText('28°')
  await page.locator('#hand').click()
  await expect(page.locator('#aim')).toHaveText('12°')
  await gesture(0, 55)
  await expect(page.locator('#stroke')).toHaveValue('Defensive block')
  await expect(page.locator('#swing')).toHaveText('Bowl · Space')
  await page.locator('#batting').click()
  await page.locator('#stats').click()
  await expect(page.locator('#metrics pre')).toContainText(/meshes\s+5/)
})
