import { club } from '../core/teams/clubs'
import type { QuickMatch } from '../core/quick/game'

export function matchResultText(g: { snapshot: Pick<QuickMatch['snapshot'], 'result'> }) {
  const r = g.snapshot.result
  return !r
    ? 'Match in progress'
    : r.winner
      ? club(r.winner).name +
        ' won by ' +
        r.margin +
        ' ' +
        (r.margin === 1 ? r.kind.slice(0, -1) : r.kind)
      : r.kind === 'abandoned' ? 'Match abandoned' : 'Match tied'
}
const safeName = (name: string) => name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export function inningsTables(g: {
  snapshot: { innings: import('../core/online/protocol').WireCard[] }
  profile: QuickMatch['profile']
}) {
  return g.snapshot.innings
    .map(
      (s) => `
 <h3>${club(s.batting).name} · ${s.score}/${s.wickets} (${s.overs})</h3>
 Run rate ${s.runRate.toFixed(2)} · ${Object.entries(s.extras)
   .map(([k, v]) => k + ' ' + v)
   .join(' · ')}
 <details open><summary>Batting</summary><table><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr>
 ${s.battingCard
   .filter((b) => b.entered)
   .map(
     (b) =>
       `<tr><td>${safeName(g.profile(b.player).name)} · ${b.out?.kind ?? 'not out'}</td><td>${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td></tr>`
   )
   .join('')}</table></details>
 <details><summary>${club(s.fielding).name} bowling</summary><table><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th></tr>
 ${s.bowlingCard.map((b) => `<tr><td>${safeName(g.profile(b.player).name)}</td><td>${b.overs}</td><td>${b.maidens}</td><td>${b.runs}</td><td>${b.wickets}</td></tr>`).join('')}</table></details>`
    )
    .join('')
}
