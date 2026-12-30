import { test, expect } from 'vitest'
import { venues, flagship, getVenue } from '../../src/core/venues'
import { clubs } from '../../src/core/teams/clubs'
import { levels } from '../../src/core/quick/ai'
import { formats, type Format } from '../../src/core/rules/competition'
import { defaults, QuickMatch } from '../../src/core/quick/game'
import { playVenue } from '../venueFixture'
import { play } from '../quickFixture'

test('every venue initializes all five formats and completes a two-innings fixture', () => {
  for (const [i, venue] of venues.entries()) {
    const team = clubs[i]!.id,
      opponent = clubs[(i + 4) % clubs.length]!.id
    for (const format of Object.keys(formats) as Format[]) {
      const match = new QuickMatch(
        { ...defaults, team, opponent, format, environment: venue.conditions },
        venue.boundary
      )
      match.toss('bat')
      expect(match.field.players).toHaveLength(11)
    }
    const { game } = playVenue(venue, {
      team,
      opponent,
      level: levels[i % levels.length]!,
      featherPower: i % 2 === 0
    })
    expect(game.snapshot.result).toBeTruthy()
    expect(game.snapshot.innings).toHaveLength(2)
    for (const s of game.snapshot.innings)
      for (const h of s.history) expect(game.match.replay(h.facts.deliveryId)).toEqual(h)
  }
})
test('weather-only reference fixtures preserve scorecards and windy fixtures replay at 30, 60 and 144 Hz', () => {
  expect(playVenue(flagship).game.snapshot).toEqual(play({}).game.snapshot)
  const coast = getVenue('oceanview')
  const options = { seed: 307, featherPower: true, team: 'royals', opponent: 'strikers' } as const
  const expected = playVenue(coast, options, 60).game.snapshot
  for (const fps of [30, 144]) expect(playVenue(coast, options, fps).game.snapshot).toEqual(expected)
})
