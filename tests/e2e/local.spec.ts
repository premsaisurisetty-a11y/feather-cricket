import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (buffer) => {
      if (buffer instanceof Uint32Array && buffer.length === 1) {
        buffer[0] = 51
        return buffer
      }
      return original(buffer)
    }
  })
})

async function timingWindow(page: Page, id: string) {
  await page.evaluate(async (id) => {
    const meter = document.getElementById(id)!
    let now = performance.now()
    performance.now = () => now
    for (let i = 0; i < 300; i++) {
      if (!meter.hidden && parseFloat(meter.querySelector('i')!.style.left) >= 49) return
      now += 1000 * (meter.hidden ? 10 : 1) / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Timing window not reached')
  }, id)
}

async function sampleInput(page: Page) {
  await page.evaluate(async () => {
    let now = performance.now()
    performance.now = () => now
    now += 2000 / 120
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
}

async function drive(page: Page, end: string, wanted?: number) {
  return page.evaluate(async ({ end, wanted }) => {
    const root = document.getElementById('localMultiplayerPanel')!
    const press = (seat: number, command: string) => {
      const b = root.querySelector<HTMLButtonElement>(`#localSeat${seat} [data-command=${command}]:not([hidden])`)
      if (b && !b.disabled && !b.closest('[hidden]')) b.click()
    }
    const marker = (id: string) => parseFloat(root.querySelector<HTMLElement>(id + ' i')!.style.left)
    const batting = () => root.querySelector('#localRole0')!.textContent!.startsWith('Batting') ? 0 : 1
    let now = performance.now()
    performance.now = () => now
    let running = false
    let adjusted = ''
    let handed = false
    const attempted = new Set<string>()
    const notes = new Set<string>()
    const roles = new Set<number>()
    const phases = new Set<string>()
    for (let i = 0; i < 6000; i++) {
      const phase = root.dataset.phase!
      const bat = batting(), field = 1 - bat
      phases.add(phase)
      roles.add(bat)
      for (const seat of [0, 1]) notes.add(root.querySelector('#localFeedback' + seat)!.textContent ?? '')
      if (phase === end && (wanted === undefined || wanted === bat)) return { roles: [...roles], phases: [...phases], notes: [...notes], power: [...attempted] }
      const ready = root.querySelector<HTMLButtonElement>('[data-local=ready]')
      if (ready && !ready.closest('[hidden]')) ready.click()
      else if (phase === 'Prepare') {
        if (adjusted !== phase) {
          const d = root.querySelector<HTMLSelectElement>(`#localSeat${field} [data-intent=delivery]`)!
          d.selectedIndex = 1
          d.dispatchEvent(new Event('change', { bubbles: true }))
          adjusted = phase
        }
        press(field, 'play')
        running = false
        handed = false
      } else if (phase === 'Run-up' || phase === 'Batting') {
        adjusted = ''
        const seat = phase === 'Run-up' ? field : bat
        const meter = root.querySelector<HTMLMeterElement>('#localCharge' + seat)!
        if (!meter.hidden && meter.value === 100) {
          press(seat, 'power')
          attempted.add(String(seat))
        }
        if (phase === 'Run-up' ? marker('#localRelease') >= 49 : marker('#localSwing') >= 49)
          press(seat, 'play')
      } else if (phase === 'Fielding') {
        if (!running) {
          press(bat, 'run')
          press(field, 'fielder')
          press(field, 'end')
          if (root.dataset.owner === '') running = true
          else if (root.dataset.owner === String(bat)) running = true
        }
        press(field, 'throw')
        if (root.dataset.owner === String(bat) && running && !handed &&
            root.querySelector('#localFeedback')!.textContent?.includes('queued')) {
          handed = true
          root.querySelector<HTMLButtonElement>('#localPass')?.click()
        }
      } else if (phase === 'Review') press(field, 'play')
      else if (phase === 'Break') press(bat, 'play')
      const precise = phase === 'Batting' && marker('#localSwing') > 42 ||
        phase === 'Run-up' && !root.querySelector<HTMLElement>('#localRelease')!.hidden && marker('#localRelease') > 39
      now += (1000 * (precise ? 1 : 16)) / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Local match stalled at ' + root.dataset.phase + ' ' + root.querySelector('#localFeedback')!.textContent)
  }, { end, wanted })
}

test('independent shared keys, live powers, two innings, authoritative card and reversed rematch', async ({ page }, info) => {
  test.setTimeout(300000)
  page.setDefaultTimeout(15000)
  await page.setViewportSize({ width: 844, height: 390 })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await page.click('#localMultiplayer')
  await expect(page.locator('#localTeam0 option')).toHaveCount(12)
  await page.selectOption('#localMode', 'keyboard')
  await page.selectOption('#localFormat', 'Quick Cricket')
  await page.selectOption('#localPowerMode', 'power')
  await page.selectOption('#localTeam0', 'challengers')
  await page.selectOption('#localTeam1', 'royals')
  await page.locator('#localName0').fill('Ari')
  await page.locator('#localName1').fill('Bo')
  await page.locator('[data-profile="0"]').click()
  await page.locator('[data-bind=play]').click()
  await page.keyboard.press('Enter')
  await expect(page.locator('#localMapStatus')).toContainText('Conflicting')
  await page.keyboard.press('KeyU')
  await expect(page.locator('#localMapStatus')).toContainText('changed to U')
  await page.locator('[data-local=profileDone]').click()
  await page.locator('#localSetup button[type=submit]').click()
  const tossWinner = Number(await page.locator('[data-local=bat]').getAttribute('data-seat'))
  await page.locator(tossWinner === 0 ? '[data-local=bat]' : '[data-local=bowl]').click()
  await expect(page.locator('#localRole0')).toContainText('Batting')
  await page.locator('canvas').focus()
  await page.keyboard.press('KeyU')
  await expect(page.locator('#localMultiplayerPanel')).toHaveAttribute('data-phase', 'Prepare')
  await page.keyboard.press('Enter')
  await expect(page.locator('#localMultiplayerPanel')).toHaveAttribute('data-phase', 'Run-up')
  await page.keyboard.press('KeyP')
  await expect(page.getByRole('dialog', { name: 'Match paused' })).toBeVisible()
  await page.locator('[data-local=resume]').click()
  const outcome = await drive(page, 'Result')
  expect(outcome.roles.sort()).toEqual([0, 1])
  expect(outcome.phases).toEqual(expect.arrayContaining(['Batting', 'Fielding', 'Break']))
  expect(outcome.power.sort()).toEqual(['0', '1'])
  expect(outcome.notes.some((line) => /Precision Delivery applied|Precision Delivery active/i.test(line))).toBe(true)
  await page.locator('[data-local=scorecard]').click()
  await expect(page.locator('#localCard h2')).toHaveText(/won by|tied/)
  await expect(page.locator('#localCard h3')).toHaveCount(2)
  await expect(page.locator('#localCard')).toContainText('Ari')
  await expect(page.locator('#localCard')).toContainText('Bo')
  const score = await page.locator('#localCard h2').innerText()
  await page.locator('#localCard [data-replay]').first().click()
  await expect(page.locator('#localReplay')).toBeVisible()
  await page.locator('[data-local=stopReplay]').click()
  await expect(page.locator('#localCard h2')).toHaveText(score)
  await page.locator('[data-local=reverse]').click()
  await page.locator('[data-local=bat]').click()
  await expect(page.locator('#localRole1')).toContainText('Batting')
  await expect(page.locator('#localCharge0')).toHaveJSProperty('value', 0)
  await page.locator('[data-local=pause]').click()
  await page.locator('#localCurtain [data-local=exit]').click()
  await expect(page.getByRole('dialog', { name: 'Leave this match?' })).toBeVisible()
  await page.locator('[data-local=confirmExit]').click()
  await expect(page.locator('#localMultiplayer')).toBeVisible()
  await expect(page.locator('#localMultiplayerPanel')).toBeEmpty()
  await page.locator('#stats').click()
  await expect(page.locator('pre')).toContainText(/meshes\s+5/)
  expect(errors, info.project.name).toEqual([])
})

test('pass and play freezes for each private handoff and cleans up on restart', async ({ page }, info) => {
  test.setTimeout(220000)
  page.setDefaultTimeout(15000)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const tap = (selector: string) => info.project.name === 'touch' ? page.tap(selector) : page.click(selector)
  await tap('#localMultiplayer')
  await page.selectOption('#localMode', 'pass')
  await page.selectOption('#localFormat', 'Super Over')
  await page.selectOption('#localVenue', 'golden-dunes')
  await page.selectOption('#localWeather', 'Windy')
  await tap('#localSetup button[type=submit]')
  await expect(page.getByRole('dialog')).toContainText('Pass to')
  await expect(page.locator('#localLive')).toHaveJSProperty('inert', true)
  await tap('[data-local=ready]')
  await tap('[data-local=bat]')
  await expect(page.getByRole('dialog')).toContainText('Set the delivery')
  await tap('[data-local=ready]')
  await expect(page.locator('#localControllers .localController:visible')).toHaveCount(1)
  await expect(page.locator('canvas')).toHaveAttribute('data-weather', 'Windy')
  await tap('#localControllers .localController:visible [data-command=play]')
  await expect(page.locator('#localMultiplayerPanel')).toHaveAttribute('data-phase', 'Run-up')
  await timingWindow(page, 'localRelease')
  await tap('#localControllers .localController:visible [data-command=play]')
  await sampleInput(page)
  await expect(page.getByRole('dialog')).toContainText('Set your shot and swing')
  await expect(page.locator('#localLive')).toHaveJSProperty('inert', true)
  await tap('[data-local=ready]')
  await timingWindow(page, 'localSwing')
  await tap('#localControllers .localController:visible [data-command=play]')
  await sampleInput(page)
  await expect(page.locator('#localFeedback')).toContainText(/Perfect|Good/)
  const result = await drive(page, 'Result')
  expect(result.roles.sort()).toEqual([0, 1])
  expect(result.phases).toContain('Fielding')
  await tap('[data-local=scorecard]')
  await expect(page.locator('#localCard h3')).toHaveCount(2)
  await tap('[data-local=rematch]')
  await expect(page.getByRole('dialog')).toContainText('Pass to')
  await tap('[data-local=ready]')
  await tap('[data-local=pause]')
  await tap('[data-local=restart]')
  await tap('[data-local=confirmRestart]')
  await expect(page.getByRole('dialog')).toContainText('Pass to')
  await tap('[data-local=ready]')
  await tap('#localToss [data-local=exit]')
  await tap('[data-local=confirmExit]')
  await expect(page.locator('#localMultiplayer')).toBeVisible()
  await expect(page.locator('#localMultiplayerPanel')).toBeEmpty()
})
