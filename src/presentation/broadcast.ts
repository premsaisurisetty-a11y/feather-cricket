import type { QuickMatch } from '../core/quick/game'
import type { Decision } from '../core/rules/adjudication'
import type { DeliveryFacts } from '../core/rules/facts'
import { club, player } from '../core/teams/clubs'

export const highlightNames = [
  'Four',
  'Six',
  'Wicket',
  'Diving catch',
  'Close run-out',
  'Feather Power',
  'Match winner'
] as const
export type Highlight = (typeof highlightNames)[number]
export type Evidence = {
  dive: boolean
  margin: number
  usedPower: boolean
  winner: boolean
  nearCatch: boolean
}
export function highlights(decision: Decision, e: Evidence): Highlight[] {
  const out: Highlight[] = []
  if (decision.boundary === 4) out.push('Four')
  if (decision.boundary === 6) out.push('Six')
  if (decision.wicket) out.push('Wicket')
  if (decision.wicket?.kind === 'caught' && e.dive) out.push('Diving catch')
  if (decision.wicket?.kind === 'runOut' && e.margin >= 0 && e.margin <= 0.5) out.push('Close run-out')
  if (e.usedPower) out.push('Feather Power')
  if (e.winner) out.push('Match winner')
  return out
}
export class Commentary {
  private last = ''
  constructor(private text = '', private readonly identify = player) {}
  delivery(
    facts: DeliveryFacts,
    decision: Decision,
    evidence: Evidence,
    context: { finalOver: boolean; rate?: number; milestone?: string; result?: string }
  ) {
    if (this.last === facts.deliveryId) return this.text
    this.last = facts.deliveryId
    const kinds = highlights(decision, evidence)
    const lines =
      decision.boundary === 6
        ? ['Over the rope on the full. Six!', 'Clean carry over the rope. Six runs.']
        : decision.boundary === 4
          ? ['Through the gap and away for four.', 'It reaches the rope. Four runs.']
          : decision.wicket
            ? [
                kinds.includes('Close run-out')
                  ? 'A close run-out. The bails came off first.'
                  : `Wicket. ${this.identify(decision.wicket.player).name} is ${decision.wicket.kind}.`
              ]
            : evidence.nearCatch
              ? ['A chance in the air, but it goes down.']
              : decision.extras.noBall
                ? ['No ball called. Watch for the free hit.']
                : decision.extras.wide
                  ? ['Wide ball. An extra to the batting side.']
                  : decision.runs === 0
                    ? ['A dot ball.', 'No run from that delivery.']
                    : decision.runs === 1
                      ? ['They make it through for one.', 'A single keeps the score moving.']
                      : [`They add ${decision.runs} from the delivery.`]
    const line = lines[(facts.sequence - 1) % lines.length]!
    const detail =
      context.result ||
      context.milestone ||
      (facts.freeHit
        ? 'That was a free hit.'
        : context.finalOver
          ? 'The final over is under way.'
          : context.rate != null && context.rate > 9
            ? `Required rate ${context.rate.toFixed(1)} per over.`
            : '')
    this.text = detail ? line + ' ' + detail : line
    return this.text
  }
}

export function scoreboard(g: QuickMatch) {
  const s = g.card
  const batter = s.battingCard.find((p) => p.player === s.striker)!
  const bowler = s.bowlingCard.find((p) => p.player === g.context.bowler)!
  return {
    batting: s.batting,
    fielding: s.fielding,
    score: s.score,
    wickets: s.wickets,
    overs: s.overs,
    batter: g.profile(batter.player).name,
    battingLine: `${batter.runs} (${batter.balls})`,
    bowler: g.profile(bowler.player).name,
    bowlingLine: `${bowler.wickets}/${bowler.runs} (${bowler.overs})`,
    target: s.target,
    needed: s.target === null ? null : Math.max(0, s.target - s.score),
    left: Math.max(0, s.rules.overs * 6 - s.balls),
    rate: s.requiredRate,
    freeHit: s.freeHit
  }
}
export function award(snapshot: QuickMatch['snapshot']) {
  const totals = new Map<string, { runs: number; wickets: number; boundaries: number }>()
  function stats(id: string) {
    let value = totals.get(id)
    if (!value) {
      value = { runs: 0, wickets: 0, boundaries: 0 }
      totals.set(id, value)
    }
    return value
  }
  for (const s of snapshot.innings) {
    for (const b of s.battingCard) {
      const p = stats(b.player)
      p.runs += b.runs
      p.boundaries += b.fours + b.sixes
    }
    for (const b of s.bowlingCard) stats(b.player).wickets += b.wickets
  }
  const rank = (p: { runs: number; wickets: number; boundaries: number }) =>
    p.runs + 15 * p.wickets + p.boundaries
  const top = [...totals].sort(([a, p], [b, q]) => rank(q) - rank(p) || a.localeCompare(b))[0]
  if (top && rank(top[1]) > 0) return { player: top[0], ...top[1], points: rank(top[1]) }
}
export const abbreviation = (id: string) =>
  club(id)
    .name.split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 3)
