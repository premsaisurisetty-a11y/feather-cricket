import { expect, test } from '@playwright/test'

test('charge and activate Precision Delivery, clear cooldown on rematch and play Classic', async ({
  page
}, info) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 844, height: 390 })
  const press = (id: string) =>
    info.project.name === 'touch' ? page.tap('#' + id) : page.click('#' + id)
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await press('quick')
  await page.selectOption('#side', 'royals')
  await page.selectOption('#rival', 'strikers')
  await expect(page.locator('#teamSummary')).toContainText('Precision Delivery')
  await page.selectOption('#powerMode', 'on')
  await page.selectOption('#difficulty', 'Hard')
  await press('toss')
  await press('bowlFirst')
  const meter = page.locator('#featherPercent')
  await expect(meter).toHaveText('0%')
  await press('feather')
  await expect(page.locator('#featherNotice')).toContainText('full charge')

  // Advance wall time and submit ordinary inputs through the visible match controls.
  const drive = (goal: string) =>
    page.evaluate(async (goal) => {
      const root = document.getElementById('match')!
      const get = (id: string) => document.getElementById(id)!
      const button = get('go') as HTMLButtonElement
      const hud = get('featherHUD')
      const delivery = get('ballType') as HTMLSelectElement
      const marker = document.querySelector<HTMLElement>('#window i')!
      let time = performance.now()
      performance.now = () => time
      for (let frame = 0; frame < 2400; frame++) {
        const phase = root.dataset.phase!
        if (
          goal === 'charged' &&
          phase === 'Run-up' &&
          get('featherReason').textContent?.startsWith('Ready')
        )
          return
        if (goal === 'cooldown' && hud.dataset.state === 'cooldown') return
        if (phase === 'Result') {
          if (goal === 'result') return
          throw Error('Result before ' + goal)
        }
        if (phase === 'Prepare' && !get('defend').hidden) {
          delivery.value = 'Yorker'
          delivery.dispatchEvent(new Event('change'))
        }
        const visible = !get('window').hidden
        if (
          ['Prepare', 'Review', 'Break'].includes(phase) ||
          (visible && parseFloat(marker.style.left) >= 49 && !button.hidden && !button.disabled)
        )
          button.click()
        time += (1000 * (visible ? 3 : 15)) / 120
        await new Promise(requestAnimationFrame)
      }
      throw Error('Timed out before ' + goal + ' at ' + root.dataset.phase)
    }, goal)
  await drive('charged')
  await expect(meter).toHaveText('100%')
  if (info.project.name === 'touch') await press('feather')
  else await page.keyboard.press('f')
  await expect(meter).toHaveText('0%')
  await expect(page.locator('#featherHUD')).toHaveAttribute('data-state', 'active')
  await drive('cooldown')
  await expect(page.locator('#featherReason')).toContainText('Cooldown')
  await drive('result')
  await press('go')
  await expect(page.locator('#cards h3')).toHaveCount(2)
  await press('again')
  await page.selectOption('#side', 'giants')
  await expect(page.locator('#teamSummary')).toContainText('Thunder Ball')
  await page.selectOption('#powerMode', 'off')
  await page.selectOption('#format', 'Super Over')
  await press('toss')
  await press('acceptToss')
  await expect(page.locator('#featherHUD')).toBeHidden()
  await drive('result')
  await press('go')
  await expect(page.locator('#cards h3')).toHaveCount(2)
  await press('leave')
  await expect(page.locator('#quick')).toBeVisible()
})
