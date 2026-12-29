import { test, expect } from 'vitest'
import { clubs, club, player } from '../../src/core/teams/clubs'
import { lineup } from '../../src/core/teams/lineup'
import { levels } from '../../src/core/quick/ai'
import { defaults, QuickMatch } from '../../src/core/quick/game'
import { uniform } from '../../src/characters/match'
import { play } from '../quickFixture'
test('all franchises complete both innings across six levels', () => {
  for (const [i, c] of clubs.entries()) {
    const opponent = clubs[(i + 5) % clubs.length]!
    const { game: g } = play({
      team: c.id,
      opponent: opponent.id,
      level: levels[i % levels.length]!,
      seed: 42 + i
    })
    expect(g.snapshot.result).toBeTruthy()
    expect(g.snapshot.innings.map((s) => s.batting).sort()).toEqual([c.id, opponent.id].sort())
    for (const s of g.snapshot.innings) {
      expect(s.battingCard.every((b) => player(b.player).team === s.batting)).toBe(true)
      expect(s.bowlingCard.every((b) => player(b.player).team === s.fielding)).toBe(true)
    }
  }
})
test('lineup snapshot, keeper, roles and restart isolation', () => {
  const c = club('giants'),
    selection = lineup(c, 'Away')
  selection.order[4] = selection.keeper = c.reserves[3]!
  selection.captain = selection.order[0]!
  const opts = { ...defaults, team: c.id, opponent: 'stars', selection }
  const g = new QuickMatch(opts)
  g.toss('bowl')
  expect(g.field.players[1]!.id).toBe(selection.keeper)
  expect(uniform(selection.keeper, 1, g).kit).toBe('Keeper')
  expect(uniform(selection.captain, 2, g)).toMatchObject({ captain: true, jersey: c.kits.Away.shirt })
  selection.order.reverse()
  expect(g.selections[0]!.order[4]).toBe(selection.keeper)
  expect(new QuickMatch({ ...opts, selection: lineup(c) }).selections[0]!.keeper).toBe(c.keeper)
  expect(() => new QuickMatch({ ...opts, team: 'stars' })).toThrow()
  expect(() => new QuickMatch({ ...opts, opponent: c.id })).toThrow()
})
test('captain and strip changes confer no scoring advantage', () => {
  const c = club(defaults.team)
  const selection = lineup(c, 'Away')
  selection.captain = c.xi[0]!
  expect(play({ selection }).game.snapshot).toEqual(play({}).game.snapshot)
})
