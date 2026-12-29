import { clubs } from '../../src/core/teams/clubs'
import { powerMatch, type Trial } from '../powerFixture'
import type { Options } from '../../src/core/quick/game'
const regimes: { trial: Trial; format: Options['format']; level: Options['level'] }[] = [
  {
    format: 'Super Over',
    level: 'Easy',
    trial: { stroke: 'Straight drive', spin: false, policy: 'opportunity' }
  },
  {
    format: 'Quick Cricket',
    level: 'Normal',
    trial: { stroke: 'Lofted drive', spin: true, policy: 'pressure', bowlFirst: true }
  },
  {
    format: 'Short Match',
    level: 'Hard',
    trial: { stroke: 'Defensive block', spin: false, policy: 'opportunity', bowlFirst: true }
  },
  {
    format: 'Short Match',
    level: 'Expert',
    trial: { stroke: 'Cover drive', spin: true, policy: 'none' }
  }
]
const row = () => ({
  played: 0,
  wins: 0,
  ties: 0,
  scores: [] as number[],
  wickets: 0,
  boundaries: 0,
  catches: 0,
  runs: 0,
  runOuts: 0,
  activated: 0,
  applied: 0,
  invalid: 0,
  cooldownBalls: 0,
  ms: 0,
  ticks: 0
})
const off = row(),
  on = row()
const byClub = new Map(clubs.map((c) => [c.id, [row(), row()] as const]))
const byMode = regimes.map(() => [row(), row()] as const)
let flipped = 0,
  scoreDelta = 0
for (const [r, regime] of regimes.entries()) {
  for (const [i, club] of clubs.entries()) {
    const opponent = clubs[(i + 1 + r * 2) % clubs.length]!.id
    for (const seed of [51, 307, 1379]) {
      const results = []
      for (const featherPower of seed === 307 ? [true, false] : [false, true]) {
        const start = performance.now()
        const { g, ticks, runs } = powerMatch(
          { team: club.id, opponent, format: regime.format, level: regime.level, seed, featherPower },
          regime.trial
        )
        const ms = performance.now() - start
        const result = g.snapshot.result!
        const innings = g.snapshot.innings
        const score = innings.find((s) => s.batting === club.id)!.score
        results.push({ featherPower, winner: result.winner, score })
        for (const m of [
          featherPower ? on : off,
          byClub.get(club.id)![Number(featherPower)]!,
          byMode[r]![Number(featherPower)]!
        ]) {
          m.played++
          m.ms += ms
          m.ticks += ticks
          m.wins += Number(result.winner === club.id)
          m.ties += Number(!result.winner)
          m.scores.push(score)
          m.runs += runs
          for (const s of innings) {
            m.wickets += s.wickets
            for (const h of s.history) {
              m.boundaries += Number(h.decision.boundary > 0)
              m.catches += Number(h.decision.wicket?.kind === 'caught')
              m.runOuts += Number(h.decision.wicket?.kind === 'runOut')
            }
          }
          for (const meter of m === byClub.get(club.id)![Number(featherPower)]
            ? [g.powers.get(club.id)!]
            : g.powers.values()) {
            m.activated += meter.activations
            m.applied += meter.uses
            m.invalid += meter.invalid
            m.cooldownBalls += meter.cooldownBalls
          }
        }
      }
      const a = results.find((v) => !v.featherPower)!,
        b = results.find((v) => v.featherPower)!
      flipped += Number(a.winner !== b.winner)
      scoreDelta += b.score - a.score
    }
  }
}
function report(a: ReturnType<typeof row>) {
  const scores = a.scores.sort((a, b) => a - b)
  return {
    ...a,
    scores: [0, 0.25, 0.5, 0.75, 1].map((q) => scores[Math.floor(q * (scores.length - 1))]).join('/'),
    winPct: ((100 * a.wins) / a.played).toFixed(2),
    microsecondsPerTick: ((1000 * a.ms) / a.ticks).toFixed(2)
  }
}
console.log(
  JSON.stringify(
    {
      off: report(off),
      on: report(on),
      flipped,
      scoreDelta,
      regimes: byMode.map((m, i) => ({
        format: regimes[i]!.format,
        off: report(m[0]),
        on: report(m[1])
      })),
      clubs: Object.fromEntries(
        [...byClub].map(([id, [a, b]]) => [id, { off: report(a), on: report(b) }])
      )
    },
    null,
    2
  )
)
