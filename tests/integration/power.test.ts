import { test, expect } from 'vitest'
import { powerMatch, type Trial } from '../powerFixture'
import { QuickMatch, defaults } from '../../src/core/quick/game'
const trial: Trial = { stroke: 'Straight drive', spin: false, policy: 'opportunity', bowlFirst: true }
test('Classic ignores power requests and preserves identical scorecards and replay', () => {
  const options = { team: 'royals', opponent: 'strikers', seed: 51, format: 'Short Match' } as const
  const basic = powerMatch(options, trial).g
  const classic = powerMatch({ ...options, featherPower: false }, trial, 30).g
  expect(classic.snapshot).toEqual(basic.snapshot)
  expect(classic.activatePower()).toBe('Classic mode')
  for (const s of classic.snapshot.innings)
    for (const h of s.history)
      expect(classic.match.replay(h.facts.deliveryId)).toEqual(basic.match.replay(h.facts.deliveryId))
  expect([...classic.powers.values()].every((m) => m.percent === 0 && m.activations === 0)).toBe(true)
})
test('enabled matches remain deterministic and CPU uses the shared power ledger', () => {
  const options = {
    team: 'royals',
    opponent: 'strikers',
    seed: 51,
    format: 'Short Match',
    level: 'Hard',
    featherPower: true
  } as const
  const a = powerMatch(options, trial, 30).g
  const b = powerMatch(options, trial, 144).g
  expect(a.snapshot).toEqual(b.snapshot)
  expect([...a.powers.values()]).toEqual([...b.powers.values()])
  expect(a.powers.get('royals')!.activations).toBeGreaterThan(0)
  expect(a.powers.get('strikers')!.activations).toBeGreaterThan(0)
  expect(a.powers.get('strikers')!.invalid).toBe(0)
  for (const m of a.powers.values()) {
    expect(m.resolutions).toBe(m.activations)
    expect(m.active).toBeUndefined()
    expect(m.uses).toBeLessThanOrEqual(m.activations)
  }
  for (const s of a.snapshot.innings)
    for (const h of s.history) expect(a.match.replay(h.facts.deliveryId)).toEqual(h)
})
test('wrong club and state cannot spend charge, and rematch gets a fresh meter', () => {
  const options = { ...defaults, team: 'royals', featherPower: true }
  const g = new QuickMatch(options)
  const meter = g.powers.get('royals')!
  meter.resolve('old legit fixture', 100)
  expect(g.activatePower()).toMatch(/Ineligible|Wait/)
  g.toss('bowl')
  expect(g.activatePower()).toMatch(/Wait/)
  expect(meter.percent).toBe(100)
  g.begin()
  expect(g.activatePower()).toBe('')
  expect(g.bowl.releasePower?.precision).toBe(0.54)
  expect(new QuickMatch(options).powers.get('royals')!.percent).toBe(0)
})
