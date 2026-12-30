import { expect, test } from '@playwright/test'
import { venues, cameraNames } from '../../src/core/venues'

test('preview eight stadiums, play windy and dry matches, and release venue resources', async ({
  page
}, info) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const press = (selector: string) =>
    info.project.name === 'touch' ? page.tap(selector) : page.click(selector)
  await press('#quick')
  await press('#venueOpen')
  await expect(page.locator('#venueList button')).toHaveCount(8)
  for (const venue of venues) {
    await press(`[data-venue=${venue.id}]`)
    await expect(page.locator('#venueTitle')).toHaveText(venue.name)
    await expect(page.locator('#venueInfo')).toContainText('Rope')
    await expect(page.locator('[data-venue=' + venue.id + ']')).toHaveAttribute('aria-pressed', 'true')
  }
  await press('[data-venue=oceanview]')
  await expect(page.locator('#windLabel')).toContainText('6 m/s')
  await page.selectOption('#pitchProfile', 'High bounce')
  await page.selectOption('#venueWeather', 'Light rain')
  await expect(page.locator('canvas')).toHaveAttribute('data-weather', 'Light rain')
  await page.selectOption('#venueWeather', 'Windy')
  await page.selectOption('#venueQuality', 'Low')
  await press('#useVenue')
  await expect(page.locator('#venueOpen')).toHaveText('Oceanview Oval')
  await page.selectOption('#format', 'Super Over')
  await page.selectOption('#powerMode', 'on')
  await press('#toss')
  await press('#batFirst')
  await expect(page.locator('#matchVenue')).toHaveText('Oceanview Oval')
  for (const camera of cameraNames) await page.selectOption('#matchCamera', camera)
  await page.selectOption('#matchCamera', 'Pitch')

  const finish = () =>
    page.evaluate(async () => {
      const root = document.getElementById('match')!
      const go = document.querySelector<HTMLButtonElement>('#go')!
      let now = performance.now()
      performance.now = () => now
      for (let i = 0; i < 1700; i++) {
        const phase = root.dataset.phase!
        if (phase === 'Result') return
        const visible = !document.getElementById('window')!.hidden
        const pct = parseFloat(document.querySelector<HTMLElement>('#window i')!.style.left)
        if (
          ['Prepare', 'Break', 'Review'].includes(phase) ||
          (visible && pct >= 47 && !go.hidden && !go.disabled)
        )
          go.click()
        now += (1000 * (visible ? 4 : 15)) / 120
        await new Promise(requestAnimationFrame)
      }
      throw Error('Match stalled in ' + root.dataset.phase)
    })

  await finish()
  await press('#go')
  await expect(page.locator('#cards h3')).toHaveCount(2)
  await expect(page.locator('#cardVenue')).toHaveText(/Oceanview Oval.*High bounce.*Windy/)
  await press('#again')
  await press('#venueOpen')
  await press('[data-venue=golden-dunes]')
  await expect(page.locator('#pitchProfile')).toHaveValue('Dry')
  await press('#useVenue')
  await page.selectOption('#powerMode', 'off')
  await press('#toss')
  await press('#acceptToss')
  await expect(page.locator('#matchVenue')).toHaveText('Golden Dunes Arena')
  await expect(page.locator('#featherHUD')).toBeHidden()
  await finish()
  await press('#go')
  await expect(page.locator('#cardVenue')).toContainText('Dry')
  await press('#leave')
  await press('#stats')
  await expect(page.locator('pre')).toContainText(/scenes\s+1\s+assets\s+1\s+meshes\s+5/)
  expect(errors).toEqual([])
})
