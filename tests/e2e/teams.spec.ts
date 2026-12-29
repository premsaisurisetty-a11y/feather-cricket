import { test, expect } from '@playwright/test'

test('franchise gallery, squad edits, away strip, complete scorecard and switch sides', async ({
  page
}, info) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const press = (selector: string) =>
    info.project.name === 'touch' ? page.tap(selector) : page.click(selector)
  await press('#quick')
  await press('#browse')
  await expect(page.locator('#clubCards button svg')).toHaveCount(12)
  await press('[data-club=giants]')
  await expect(page.locator('#side')).toHaveValue('giants')
  await expect(page.locator('#rival option[value=giants]')).toBeDisabled()
  await page.selectOption('#rival', 'guardians')
  await page.selectOption('#teamKit', 'Away')
  await expect(page.locator('#teamSummary')).toContainText('Away')
  await press('#opponentOpen')
  await expect(page.locator('#clubStory')).toContainText('Owl Guardians')
  await expect(page.locator('#captain')).toBeDisabled()
  await press('#cancelXI')
  await press('#rosterOpen')
  await expect(page.locator('#roster details')).toHaveCount(15)
  await press('#roster details:first-child summary')
  await expect(page.locator('#roster details:first-child .skills span')).toHaveCount(15)
  await page.selectOption('#captain', 'O-07')
  await expect(page.locator('#confirmXI')).toBeDisabled()
  await page.selectOption('#captain', 'O-02')
  await press('#roster details:last-child summary')
  await page.selectOption('#roster details:last-child select', 'O-05')
  await expect(page.locator('#keeper')).toHaveValue('O-15')
  const captain = await page.locator('#captain option:checked').innerText()
  await press('#confirmXI')
  await page.selectOption('#format', 'Super Over')
  await page.selectOption('#difficulty', 'Easy')
  await press('#toss')
  await expect(page.locator('#intro')).toContainText(captain)
  await press('#batFirst:visible,#acceptToss:visible')
  // Drive only the visible HUD and wall clock. No injection of scores or ball outcomes.
  await page.evaluate(async () => {
    const root = document.getElementById('match')!
    const go = document.querySelector<HTMLButtonElement>('#go')!
    let t = performance.now()
    performance.now = () => t
    for (let n = 0; n < 1400; n++) {
      const stage = root.dataset.phase!
      if (stage === 'Result') return
      const meter = !document.getElementById('window')!.hidden
      const mark = parseFloat(document.querySelector<HTMLElement>('#window i')!.style.left)
      if (
        ['Prepare', 'Review', 'Break'].includes(stage) ||
        (meter && mark >= 44 && !go.hidden && !go.disabled)
      )
        go.click()
      t += (1000 * (meter ? 4 : 15)) / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Stalled in ' + root.dataset.phase)
  })
  await press('#go')
  for (const name of ['Ostrich Giants', 'Owl Guardians', captain])
    await expect(page.locator('#cards')).toContainText(name)
  await press('#again')
  await page.selectOption('#side', 'guardians')
  await expect(page.locator('#rival')).toHaveValue('giants')
  await press('#toss')
  await press('#batFirst:visible,#acceptToss:visible')
  await expect(page.locator('#match')).toHaveAttribute('data-phase', 'Prepare')
  await press('#leave')
  await press('#stats')
  await expect(page.locator('pre')).toContainText(/meshes\s+5/)
  expect(errors).toEqual([])
})
