import { expect, test, type Page } from '@playwright/test'
async function finish(page: Page) {
  await page.evaluate(async () => {
    const root = document.getElementById('match')!
    const go = document.querySelector<HTMLButtonElement>('#go')!
    let now = performance.now()
    performance.now = () => now
    for (let i = 0; i < 1800; i++) {
      const stage = root.dataset.phase!
      if (stage === 'Result') return
      const meter = !document.getElementById('window')!.hidden
      const marker = parseFloat(document.querySelector<HTMLElement>('#window i')!.style.left)
      if (['Prepare', 'Review', 'Break'].includes(stage) ||
          (meter && marker >= 48 && !go.disabled && !go.hidden)) go.click()
      now += (1000 * (meter ? 4 : 15)) / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Match did not advance')
  })
}

test('create, train, earn a stage, equip gear, play career cricket and restore career and tournament', async ({ page }, info) => {
  test.setTimeout(240000)
  page.setDefaultTimeout(15000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const press = (selector: string) => info.project.name === 'touch' ? page.tap(selector) : page.click(selector)
  if (info.project.name === 'desktop') await page.locator('#career').press('Enter')
  else await press('#career')
  await expect(page.locator('#careerCreator [name=species] option')).toHaveCount(12)
  await page.locator('#careerCreator [name=name]').fill('Ari Quill')
  await page.selectOption('#careerCreator [name=species]', 'Penguin')
  await page.selectOption('#careerCreator [name=team]', { index: 4 })
  await page.selectOption('#careerCreator [name=style]', 'Wrist spin')
  await expect(page.locator('#careerHub')).toHaveAttribute('data-preview', 'true')
  await page.locator('#careerCreator [name=number]').fill('-1')
  expect(await page.locator('#careerCreator [name=number]').evaluate((input) => (input as HTMLInputElement).validity.valid)).toBe(false)
  await expect(page.locator('#rigReport')).toContainText('Sockets OK')
  await page.locator('#careerCreator [name=number]').fill('99')
  await press('#careerCreator button[type=submit]')
  await expect(page.getByRole('heading', { name: 'Ari Quill · Rookie' })).toBeVisible()
  await press('[data-career-tab=Training]:not(nav button)')
  await press('[data-career-action=train]')
  await press('#swing')
  await page.evaluate(async () => {
    let now = performance.now()
    performance.now = () => now
    const needle = document.querySelector<HTMLElement>('#meter i')!
    const swing = document.querySelector<HTMLButtonElement>('#swing')!
    for (let i = 0; i < 600; i++) {
      if (swing.textContent?.startsWith('Next')) return
      const position = parseFloat(needle.style.left)
      if (position >= 71 && !swing.disabled) swing.click()
      now += (1000 * (position > 58 && !swing.disabled ? 1 : 14)) / 120
      await new Promise(requestAnimationFrame)
    }
    throw Error('Career drill timed out')
  })
  await expect(page.locator('#careerExerciseResult')).toContainText('Rising Star')
  await press('#careerDrillBack')
  await press('#careerHub nav [data-career-tab=Equipment]')
  await press('[data-buy=gold-shoes]')
  await press('[data-equip=gold-shoes]')
  await expect(page.locator('[data-equip=gold-shoes]')).toHaveText('Unequip Gold shoes')
  await press('[data-career-action=equipmentPreview]')
  await expect(page.locator('#careerHub')).toHaveAttribute('data-preview', 'true')
  await press('#careerHub nav [data-career-tab=Franchise]')
  await press('[data-career-action=match]')
  await expect(page.locator('#fixtureType')).toContainText('Franchise career match')
  await page.locator('#batFirst:visible, #acceptToss:visible').press('Enter')
  await finish(page)
  await press('#go')
  await expect(page.locator('#cards')).toContainText('Ari Quill')
  await expect(page.locator('#cardTitle')).toContainText('XP')
  await press('#competitionDone')
  await press('#careerHub nav [data-career-tab=Achievements]')
  await expect(page.getByText('Feather Fury', { exact: true })).toBeVisible()
  await press('#careerHub nav [data-career-tab=Saves]')
  await press('[data-career-action=save]')
  await expect(page.locator('#storageStatus')).toHaveText('Progress saved on this device')
  await press('#careerHub [data-career-action=exit]')
  await press('#tournaments')
  await press('[data-mode=cup]')
  await page.selectOption('#competitionFormat', 'Super Over')
  await press('#tournamentHub [data-action=start]')
  await page.locator('#tournamentDelegate').check()
  await press('#tournamentHub [data-action=simulate]')
  await expect(page.locator('#tournamentStatus')).toHaveText('Fixture complete')
  // A save queued by the fixture must commit before navigating away.
  await press('#tournamentHub [data-action=exit]')
  await press('#career')
  await press('#careerHub nav [data-career-tab=Saves]')
  await press('[data-career-action=save]')
  await expect(page.locator('#storageStatus')).toHaveText('Progress saved on this device')
  await page.reload()
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  await press('#career')
  await expect(page.getByRole('heading', { name: /Ari Quill · (Rising Star|Professional|Franchise Icon)/ })).toBeVisible()
  await press('#careerHub nav [data-career-tab=Equipment]')
  await expect(page.locator('[data-equip=gold-shoes]')).toHaveText('Unequip Gold shoes')
  await press('#careerHub [data-career-action=exit]')
  await press('#tournaments')
  await press('[data-mode=cup]')
  await expect(page.getByText('1 of 12 scheduled fixtures complete')).toBeVisible()
  await press('#tournamentHub [data-action=exit]')
  await press('#stats')
  await expect(page.locator('pre')).toContainText(/meshes\s+5/)
  expect(errors).toEqual([])
})
