import { expect, test } from '@playwright/test'

test('studio menu, stored accessibility preferences, tutorial and score-safe replay', async ({
  page
}, info) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 844, height: 390 })
  const click = (id: string) =>
    info.project.name === 'touch' ? page.tap('#' + id) : page.click('#' + id)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#studioSplash')).toContainText('Small Potato Studios')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await click('settings')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.locator('#pref-motion').check()
  await page.locator('#pref-mute').check()
  await page.selectOption('#pref-quality', 'Low')
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'true')
  await click('studioDialogClose')
  await page.reload()
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await click('settings')
  await expect(page.locator('#pref-motion')).toBeChecked()
  await expect(page.locator('#pref-mute')).toBeChecked()
  await expect(page.locator('#pref-quality')).toHaveValue('Low')
  await click('studioDialogClose')
  await click('tutorials')
  await expect(page.locator('#lessonList button')).toHaveCount(10)
  await page.locator('[data-lesson="9"]').click()
  await click('lessonNo')
  await expect(page.locator('#lessonCompletion')).toHaveText('Completed')
  await page.locator('[data-lesson="0"]').click()
  await click('lessonPlay')
  await expect(page.locator('#feedback')).toBeVisible()
  await click('trainingRetry')
  await click('trainingClose')
  await click('batting')

  await click('quick')
  await page.selectOption('#format', 'Super Over')
  await click('toss')
  await expect(page.locator('#coin')).toBeVisible()
  await click('batFirst')
  const finish = (last = false) =>
    page.evaluate(async (last) => {
      const root = document.getElementById('match')!
      const go = document.querySelector<HTMLButtonElement>('#go')!
      let now = performance.now()
      performance.now = () => now
      for (let i = 0; i < 1800; i++) {
        const stage = root.dataset.phase!
        if (last ? stage === 'Result' : ['Review', 'Break', 'Result'].includes(stage)) return
        const meter = !document.getElementById('window')!.hidden
        const pct = parseFloat(document.querySelector<HTMLElement>('#window i')!.style.left)
        if (
          ['Prepare', 'Review', 'Break'].includes(stage) ||
          (meter && pct >= 48 && !go.disabled && !go.hidden)
        )
          go.click()
        now += (1000 * (meter ? 4 : 15)) / 120
        await new Promise(requestAnimationFrame)
      }
      throw Error('Match did not advance')
    }, last)
  await finish()
  await expect(page.locator('#commentaryLine')).toBeVisible()
  const total = await page.locator('#total').textContent()
  await click('lastReplay')
  await expect(page.locator('#replayHUD')).toBeVisible()
  await click('replayPause')
  await expect(page.locator('#replayPause')).toHaveText('Resume replay')
  await page.selectOption('#replaySpeed', '0.5')
  await page.selectOption('#replayAngle', 'Reverse')
  await click('replaySkip')
  await expect(page.locator('#replayHUD')).toBeHidden()
  await expect(page.locator('#total')).toHaveText(total!)
  await finish(true)
  await click('go')
  await expect(page.locator('#cards h3')).toHaveCount(2)
  await expect(page.locator('#highlights button')).not.toHaveCount(0)
  await click('again')
  await expect(page.locator('#matchSetup')).toBeVisible()
  await click('leave')
  await expect(page.locator('#quick')).toBeVisible()
  expect(errors).toEqual([])
})
