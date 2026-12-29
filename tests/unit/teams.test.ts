import { test, expect } from 'vitest'
import { clubs, players, player, club, light } from '../../src/core/teams/clubs'
import { lineup, matchup, roster, validateCatalog } from '../../src/core/teams/lineup'
import { averages, attributes, batting, bowling, effect, roles } from '../../src/core/teams/players'
import { formats, preset, type Format } from '../../src/core/rules/competition'
import { species, actions } from '../../src/characters/rig'
import { uniform } from '../../src/characters/match'
import { Runner } from '../../src/core/quick/running'

const a = club('united'),
  b = club('challengers')
test('complete original identities, mapped species and disabled cues', () => {
  validateCatalog()
  expect(clubs).toHaveLength(12)
  for (const key of ['id', 'name', 'crest'] as const)
    expect(new Set(clubs.map((c) => c[key])).size).toBe(12)
  expect(new Set(clubs.map((c) => c.species))).toEqual(new Set(species))
  expect(actions).toHaveLength(53)
  for (const c of clubs) {
    expect(c.crest).toContain('<svg')
    expect(c.reserves).toHaveLength(4)
    expect(c.kits.Home.shirt).not.toBe(c.kits.Away.shirt)
    expect(actions).toContain(c.presentation.trophy)
    for (const cue of Object.values(c.audio)) {
      expect(cue.status).toBe('pending')
      expect(cue.text).toBeTruthy()
    }
  }
})
test('unique profiles, coherent roles and bounded stats for both starters and bench', () => {
  expect(new Set(clubs.flatMap((c) => c.xi)).size).toBe(132)
  expect(players.size).toBe(180)
  expect(new Set([...players.values()].map((p) => p.name)).size).toBe(180)
  expect(new Set([...players.values()].map((p) => JSON.stringify(p.ratings))).size).toBe(180)
  for (const c of clubs) {
    expect(new Set(c.xi.map((id) => player(id).role))).toEqual(new Set(roles))
    for (const p of c.squad) {
      expect(p.team).toBe(c.id)
      expect(attributes.every((k) => p.ratings[k] >= 1 && p.ratings[k] <= 100)).toBe(true)
      if (p.role === 'Fast bowler') expect(p.ratings.pace).toBeGreaterThan(80)
      if (p.role.endsWith('batter')) expect(p.ratings.timing).toBeGreaterThan(65)
      if (p.role === 'All-rounder')
        expect(Math.min(p.ratings.accuracy, p.ratings.timing)).toBeGreaterThan(60)
    }
  }
})
test('every format and ordered opponent pair has eligible bowlers and distinguishable shirts', () => {
  for (const c of clubs)
    for (const d of clubs)
      if (c !== d)
        for (const format of Object.keys(formats) as Format[])
          for (const kit of ['Home', 'Away'] as const) {
            const { kits } = matchup(lineup(c, kit), lineup(d), preset(format))
            expect(kits[c.id]).toEqual(c.kits[kit])
            expect(Math.abs(light(kits[c.id]!.shirt) - light(kits[d.id]!.shirt))).toBeGreaterThanOrEqual(
              0.25
            )
          }
})
test('reject missing, duplicate, foreign or ineligible selections', () => {
  const l = lineup(a)
  for (const bad of [
    { order: l.order.slice(1) },
    { order: [l.order[1]!, ...l.order.slice(1)] },
    { order: [b.xi[0]!, ...l.order.slice(1)] },
    { captain: l.deputy },
    { captain: a.reserves[0]! },
    { deputy: b.captain },
    { keeper: l.captain },
    { keeper: a.reserves[3]! }
  ])
    expect(() => roster({ ...l, ...bad })).toThrow()
  expect(() => matchup(l, l, preset('Super Over'))).toThrow()
  expect(() => player('unknown')).toThrow()
})
test('reserve substitutions follow actual format quotas', () => {
  const l = lineup(a)
  l.order[7] = a.reserves[0]!
  expect(() => matchup(l, lineup(b), preset('Feather T20'))).toThrow(/Insufficient/)
  expect(matchup(l, lineup(b), preset('Quick Cricket')).teams[0].bowlers).toHaveLength(4)
  expect(a.xi).not.toEqual(l.order)
})
test('ratings adjust actions within limits and summaries reflect XI', () => {
  const r = player(a.captain).ratings
  const low = {
    ...r,
    power: 1,
    control: 1,
    timing: 1,
    pace: 1,
    spin: 1,
    swing: 1,
    accuracy: 1,
    stamina: 1
  }
  const high = {
    ...r,
    power: 100,
    control: 100,
    timing: 100,
    pace: 100,
    spin: 100,
    swing: 100,
    accuracy: 100,
    stamina: 100
  }
  expect([effect(-1), effect(70), effect(150)]).toEqual([-1, 0, 1])
  expect(batting(high)).toMatchObject({ strength: 1.065, window: 14, control: 1.09 })
  expect(batting(low)).toMatchObject({ strength: 0.935, window: 10, control: 0.91 })
  for (const key of ['pace', 'accuracy', 'swing', 'spin', 'recovery'] as const)
    expect(bowling(high)[key]).toBeGreaterThan(bowling(low)[key])
  const xi = a.xi.map(player)
  const stats = averages(xi)
  expect(averages(xi.map((p) => ({ ...p, ratings: high }))).Bat).toBeGreaterThan(stats.Bat)
  expect(averages(xi.map((p) => ({ ...p, ratings: low }))).Bowl).toBeLessThan(stats.Bowl)
  expect(
    averages(xi.map((p) => ({ ...p, ratings: { ...p.ratings, catching: 100 } }))).Field
  ).toBeGreaterThan(stats.Field)
  for (const p of xi) {
    const runner = new Runner(p.id, 1, 8)
    expect(runner.speed).toBeCloseTo(8 * (1 + 0.065 * effect(p.ratings.running)))
    expect(runner.fatigue).toBeCloseTo(0.34 * (1 - 0.12 * effect(p.ratings.stamina)))
    expect(uniform(p.id, 2)).toMatchObject({
      playerId: p.id,
      number: p.number,
      captain: p.id === a.captain,
      species: a.species
    })
  }
})
