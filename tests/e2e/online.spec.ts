import { expect, test, type Page } from '@playwright/test'

const online = '#onlineMultiplayerPanel'
const act = (name: string) => online + ' [data-online="' + name + '"]'
const phase = (page: Page, name: string) => expect(page.locator(online)).toHaveAttribute('data-phase', name)

async function enter(page: Page) {
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await page.locator('#onlineMultiplayer').click()
  await expect(page.locator('#onlineConnection')).toContainText('Connected')
}
async function drive(page: Page, end: string) {
  return page.evaluate(async (end) => {
    const root = document.querySelector<HTMLElement>('#onlineMultiplayerPanel')!
    const phases = new Set<string>()
    const attempted = new Set<string>()
    const commands = new Set<string>()
    const meter = root.querySelector<HTMLElement>('#onlineTiming')!
    let clock = ''
    let attemptedAt = 0
    const pressed = (name: string, once = true) => {
      const b = root.querySelector<HTMLButtonElement>('[data-command="' + name + '"]')
      if (!b || b.hidden || b.disabled || b.closest('[hidden]')) return
      if (once && attempted.has(name)) return
      b.click()
      commands.add(name)
      attempted.add(name)
    }
    for (let i = 0; i < 4200; i++) {
      const phase = root.dataset.phase ?? ''
      if (phase === end) return { phases: [...phases], commands: [...commands] }
      const tick = Number(root.dataset.tick)
      if (tick - attemptedAt > 24) {
        attempted.delete('release')
        attempted.delete('start')
        attempted.delete('advance')
        attemptedAt = tick
      }
      if (phase !== clock) {
        phases.add(phase)
        clock = phase
        attempted.clear()
        attemptedAt = tick
      }
      if (phase === 'Prepare') {
        const delivery = root.querySelector<HTMLSelectElement>('#onlineDelivery')!
        if (!delivery.closest('[hidden]') && !attempted.has('configure')) {
          delivery.value = '1'
          delivery.dispatchEvent(new Event('change', { bubbles: true }))
          attempted.add('configure')
        }
        pressed('start')
      } else if (phase === 'Run-up' || phase === 'Batting') {
        pressed('power')
        if (!meter.hidden && Number(meter.dataset.delta) <= 0)
          pressed(phase === 'Run-up' ? 'release' : 'swing')
      } else if (phase === 'Fielding') {
        pressed('run')
        pressed('catch')
        pressed('throw')
        if (tick > attemptedAt + 45 && tick % 24 < 6) pressed('throw', false)
      } else if (phase === 'Review' || phase === 'Break') pressed('advance')
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error('Online match stalled at ' + root.dataset.phase + ' · ' + root.textContent)
  }, end)
}

test('two independent online players complete a match, recover their seat and rematch', async ({ browser, page, context }, info) => {
  test.setTimeout(180000)
  const pageErrors: string[] = []
  const use = info.project.use
  const peerContext = await browser.newContext({
    baseURL: use.baseURL ?? 'http://127.0.0.1:' + (process.env.FEATHER_E2E_PORT ?? 4174), viewport: { width: 844, height: 390 },
    ...(use.hasTouch ? { hasTouch: true, isMobile: true } : {})
  })
  await page.setViewportSize({ width: 844, height: 390 })
  const other = await peerContext.newPage()
  for (const tab of [page, other]) {
    await tab.addInitScript(() => {
      if (!localStorage.getItem('feather-presentation-v1')) {
        localStorage.setItem('feather-presentation-v1', JSON.stringify({ quality: 'Low' }))
      }
    })
  }
  for (const tab of [page, other]) tab.on('pageerror', (e) => pageErrors.push(e.message))
  try {
    await Promise.all([enter(page), enter(other)])
    await page.locator('#onlinePower').selectOption('power')
    await page.locator(act('create')).click()
    const invite = page.locator('#onlineCode')
    await expect(invite).toHaveText(/^Invitation code [A-Z2-9]{8}$/)
    await other.locator('#onlineJoin').fill((await invite.innerText()).split(' ').at(-1)!)
    await other.locator(act('join')).click()
    await expect(other.locator('#onlineSeat1')).toContainText('You')
    await expect(other.locator('#onlinePower')).toHaveValue('power')
    await other.locator('#onlineTeam').selectOption('royals')
    await expect(page.locator('#onlineSeat1')).toContainText('Flamingo Royals')
    await page.locator('#onlineTeam').selectOption('challengers')
    await expect(other.locator('#onlineSeat0')).toContainText('Chicken Challengers')
    for (const tab of [page, other]) {
      const ready = tab.locator(act('ready'))
      if (use.hasTouch) await ready.tap()
      else await ready.click()
    }
    await Promise.all([phase(page, 'Toss'), phase(other, 'Toss')])
    const tossOwner = await page.locator(act('bat')).isVisible() ? page : other
    await tossOwner.locator(act('bat')).click()
    await Promise.all([phase(page, 'Prepare'), phase(other, 'Prepare')])
    for (const tab of [page, other]) await expect(tab.locator('#onlineCharge')).toContainText('Power 0%')

    // Reload gives the second browser a new socket while preserving its guest credential.
    await other.reload()
    await expect(other.locator('#name')).toHaveText('Feather Arena')
    await expect(page.locator('#onlineWait')).toContainText('Opponent disconnected')
    await other.locator('#onlineMultiplayer').click()
    await expect(other.locator('#onlineConnection')).toContainText('Reconnected')
    await phase(other, 'Prepare')
    expect(context).not.toBe(peerContext)

    const reports = await Promise.all([drive(page, 'Result'), drive(other, 'Result')])
    expect(reports.flatMap((r) => r.commands)).toEqual(expect.arrayContaining(['release', 'swing', 'run', 'catch']))
    expect(reports[0]?.phases).toEqual(expect.arrayContaining(['Run-up', 'Batting', 'Fielding', 'Break']))
    await expect(page.locator('#onlineResult')).toContainText(/won by|tied/)
    await expect(other.locator('#onlineResult')).toHaveText(await page.locator('#onlineResult').innerText())
    for (const tab of [page, other]) {
      await tab.locator(act('card')).click()
      await expect(tab.locator('#onlineTables h3')).toHaveCount(2)
      await expect(tab.locator('#onlineClips button').first()).toBeVisible()
      await tab.locator(act('closeCard')).click()
    }
    await page.locator(act('rematch')).click()
    await expect(page.locator(act('rematch'))).toHaveText('Rematch requested')
    await other.locator(act('rematch')).click()
    await Promise.all([phase(page, 'Toss'), phase(other, 'Toss')])
    await expect((tossOwner === page ? other : page).locator(act('bat'))).toBeVisible()
    await expect((tossOwner === page ? other : page).locator(act('bowl'))).toBeHidden()
    await page.locator(act('exit')).click()
    await page.locator(act('confirmExit')).click()
    await expect(page.locator(online)).toBeHidden()
    await expect(other.locator('#onlineResult')).toHaveText('Match abandoned')
    await expect(page.locator('#quick')).toBeVisible()
    expect(pageErrors).toEqual([])
  } finally {
    await peerContext.close()
  }
})

test('a server outage leaves offline practice available', async ({ page }) => {
  await page.routeWebSocket('**/online', (ws) => ws.close())
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await page.locator('#onlineMultiplayer').click()
  await expect(page.locator('#onlineConnection')).toContainText('Server unavailable')
  await expect(page.locator(act('create'))).toBeDisabled()
  await page.locator(act('exit')).click()
  await page.locator(act('confirmExit')).click()
  await page.locator('#batting').click()
  await expect(page.locator('#batting')).toHaveText('Exit practice')
})
