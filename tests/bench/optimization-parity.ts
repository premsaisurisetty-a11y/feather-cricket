import { createHash } from 'node:crypto'
import { levels } from '../../src/core/quick/ai'
import { play } from '../quickFixture'
import { getVenue } from '../../src/core/venues'

for (const level of levels) {
  const digest = createHash('sha256')
  for (let seed = 1; seed <= 5; seed++) {
    const venue = getVenue(seed % 2 ? 'oceanview' : 'golden-dunes')
    const { game, ticks } = play({ seed, format: 'Quick Cricket', level, featherPower: seed % 2 === 0,
      environment: { ...venue.conditions, seed } })
    digest.update(JSON.stringify({ ticks, state: game.snapshot }))
  }
  console.log(level, digest.digest('hex'))
}
