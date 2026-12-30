import { test, expect } from '@playwright/test'
import { species, actions } from '../../src/characters/rig'

test('inspect rigs, equipment, contact and repeated match cleanup', async ({ page }, info) => {
  test.setTimeout(120000)
  await page.setViewportSize({ width: 844, height: 390 })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Feather Arena')
  const press = (id: string) =>
    info.project.name === 'touch' ? page.tap('#' + id) : page.click('#' + id)
  await press('birds')
  const report = page.locator('#rigReport')
  await expect(page.locator('#clip option')).toHaveCount(actions.length)
  for (const name of species) {
    await page.selectOption('#species', name)
    await expect(page.locator('#birdName')).toHaveText(name)
    await expect(report).toContainText('Sockets OK')
  }
  for (const id of ['sideView', 'backView', 'front']) await press(id)
  await page.locator('#zoomBird').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#zoomBird')).toHaveValue('101')
  for (const action of ['Running', 'Spin delivery', 'Catching', 'Victory', 'Pull shot'])
    await page.selectOption('#clip', action)
  await expect(page.locator('#kit')).toHaveValue('Batting')
  await press('cue')
  await expect(report).toContainText('impact Δ 0')
  await press('freeze')
  await page.selectOption('#kit', 'Keeper')
  await press('leaveStudio')
  for (let i = 0; i < 2; i++) {
    await press('quick')
    await page.locator('#toss').scrollIntoViewIfNeeded()
    if (info.project.name === 'firefox') await page.locator('#toss').press('Enter')
    else await press('toss')
    await expect(page.locator('#coin')).toBeVisible()
    await press(i ? 'acceptToss' : 'bowlFirst')
    await page.keyboard.press('i')
    await expect(page.locator('pre')).toContainText(/meshes\s+21\b/)
    await page.keyboard.press('i')
    await press('go')
    await press('leave')
  }
  await press('stats')
  await expect(page.locator('pre')).toContainText(/meshes\s+5\b/)
  expect(errors).toEqual([])
})
