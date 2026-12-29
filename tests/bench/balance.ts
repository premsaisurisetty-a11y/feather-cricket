import { clubs } from '../../src/core/teams/clubs'
import { play } from '../quickFixture'
function row() {
  return {
    wins: 0,
    ties: 0,
    bat: 0,
    legal: 0,
    charged: 0,
    bowled: 0,
    catches: 0,
    outs: 0,
    runouts: 0,
    scores: [] as number[],
    wickets: [] as number[]
  }
}
const rows = new Map(clubs.map((c) => [c.id, row()]))
const seeds = [13, 51, 307, 614, 1, 42, 72, 141, 205, 429, 512, 341, 598, 101, 255, 97]
const round = (n: number) => Number(n.toFixed(2))
function distribution(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  return [0, 0.25, 0.5, 0.75, 1].map((q) => sorted[Math.floor((sorted.length - 1) * q)]).join('/')
}
for (const a of clubs)
  for (const b of clubs)
    if (a !== b)
      for (const seed of seeds) {
        const { snapshot } = play({
          team: a.id,
          opponent: b.id,
          format: 'Super Over',
          level: 'Normal',
          seed
        }).game
        for (const s of snapshot.innings) {
          const x = rows.get(s.batting)!,
            y = rows.get(s.fielding)!
          x.scores.push(s.score)
          x.wickets.push(s.wickets)
          x.bat += s.battingCard.reduce((sum, p) => sum + p.runs, 0)
          x.legal += s.balls
          y.charged += s.bowlingCard.reduce((sum, p) => sum + p.runs, 0)
          y.bowled += s.balls
          for (const { decision: d } of s.history) {
            if (d.wicket?.bowlerCredit) y.outs++
            if (d.wicket?.kind === 'caught') y.catches++
            if (d.wicket?.kind === 'runOut') y.runouts++
          }
          if (snapshot.result?.winner === s.batting) x.wins++
          else if (!snapshot.result?.winner) x.ties++
        }
      }
for (const [id, r] of rows) {
  const n = r.scores.length
  console.log(
    '| ' +
      [
        id,
        n,
        r.wins,
        r.ties,
        round((100 * r.wins) / n),
        round((r.bat * 6) / r.legal),
        round((r.charged * 6) / r.bowled),
        r.outs,
        r.catches,
        r.runouts,
        distribution(r.scores),
        distribution(r.wickets)
      ].join(' | ') +
      ' |'
  )
}
