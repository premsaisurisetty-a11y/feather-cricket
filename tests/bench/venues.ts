import { venues, flagship } from '../../src/core/venues'
import { playVenue } from '../venueFixture'

const seeds = [13, 51, 307, 512, 614, 1379]
const fixtures = seeds.flatMap((seed) =>
  [false, true].map((featherPower) => ({
    seed,
    featherPower,
    format: 'Quick Cricket' as const,
    team: 'royals',
    opponent: 'strikers'
  }))
)
function measure(venue: typeof flagship) {
  const tally = {
    matches: 0,
    userWins: 0,
    ties: 0,
    runs: 0,
    wickets: 0,
    fours: 0,
    sixes: 0,
    catches: 0,
    changedResults: 0,
    ticks: 0,
    ms: 0
  }
  const results = fixtures.map((options) => {
    const start = performance.now()
    const { game, ticks } = playVenue(venue, options)
    tally.ms += performance.now() - start
    tally.ticks += ticks
    tally.matches++
    const winner = game.snapshot.result?.winner ?? ''
    tally.userWins += Number(winner === options.team)
    tally.ties += Number(!winner)
    for (const s of game.snapshot.innings) {
      tally.runs += s.score
      tally.wickets += s.wickets
      for (const { decision } of s.history) {
        tally.fours += Number(decision.boundary === 4)
        tally.sixes += Number(decision.boundary === 6)
        tally.catches += Number(decision.wicket?.kind === 'caught')
      }
    }
    return winner
  })
  return { tally, results }
}
const reference = measure(flagship)
for (const venue of venues) {
  const test = venue === flagship ? reference : measure(venue)
  test.tally.changedResults = test.results.filter((winner, i) => winner !== reference.results[i]).length
  console.log(JSON.stringify({ venue: venue.name, ...test.tally }))
}
