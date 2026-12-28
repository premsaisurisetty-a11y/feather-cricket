import { extras, sumExtras, type Decision, type Wicket } from './adjudication'
import { check, notation, fieldLimit, type CompetitionRules, type Team } from './competition'
import type { DeliveryFacts } from './facts'

function partnership(a: string, b: string) {
  return { players: [a, b], runs: 0, balls: 0 }
}
export function innings(
  id: string,
  batting: Team,
  bowling: Team,
  rules: CompetitionRules,
  target: number | null,
  round: number
) {
  const [a, b] = batting.order as [string, string, ...string[]]
  return {
    id,
    round,
    batting: batting.id,
    fielding: bowling.id,
    rules,
    target,
    limit: Math.min(rules.wickets, batting.order.length - 1),
    score: 0,
    balls: 0,
    wickets: 0,
    freeHit: false,
    complete: false,
    extras: extras(),
    striker: a,
    nonStriker: b,
    next: 2,
    currentBowler: '',
    previousBowler: '',
    overCost: 0,
    battingCard: batting.order.map((player, index) => ({
      player,
      entered: index < 2,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: null as Wicket | null
    })),
    bowlingCard: bowling.bowlers.map((player) => ({
      player,
      balls: 0,
      runs: 0,
      wickets: 0,
      maidens: 0,
      wides: 0,
      noBalls: 0
    })),
    partnerships: [partnership(a, b)],
    fall: [] as { score: number; balls: number; wicket: Wicket }[],
    history: [] as { facts: DeliveryFacts; decision: Decision; score: number; balls: number }[]
  }
}
export type Innings = ReturnType<typeof innings>
export function eligible(s: Innings, id: string) {
  const bowler = s.bowlingCard.find((b) => b.player === id)
  if (!bowler || s.complete) return false
  if (s.currentBowler) return s.currentBowler === id
  if (!s.rules.consecutive && s.previousBowler === id) return false
  if (bowler.balls >= s.rules.quota * 6) return false
  if (s.rules.consecutive) return true
  // Leave enough alternating slots to finish without exceeding any quota.
  const remaining = s.rules.overs - s.balls / 6 - 1
  const slots = s.bowlingCard.reduce(
    (n, b) =>
      n +
      Math.min(
        s.rules.quota - b.balls / 6 - Number(b === bowler),
        b === bowler ? Math.floor(remaining / 2) : Math.ceil(remaining / 2)
      ),
    0
  )
  return slots >= remaining
}
function swap(s: Innings) {
  ;[s.striker, s.nonStriker] = [s.nonStriker, s.striker]
}
export function apply(s: Innings, f: DeliveryFacts, d: Decision) {
  const striker = s.battingCard.find((b) => b.player === s.striker)!
  const bowler = s.bowlingCard.find((b) => b.player === f.bowler)!
  const pair = s.partnerships.at(-1)!
  const charged = d.bat + d.extras.noBall + d.extras.wide
  const legal = Number(d.legal)
  s.currentBowler = f.bowler
  s.score += d.runs
  s.balls += legal
  s.freeHit = d.freeHit
  for (const k of Object.keys(s.extras) as (keyof typeof s.extras)[]) s.extras[k] += d.extras[k]
  striker.runs += d.bat
  striker.balls += Number(!d.extras.wide && (d.legal || d.extras.noBall > 0))
  striker.fours += Number(d.boundary === 4)
  striker.sixes += Number(d.boundary === 6)
  bowler.balls += legal
  bowler.runs += charged
  bowler.noBalls += Number(d.extras.noBall > 0)
  bowler.wides += Number(d.extras.wide > 0)
  s.overCost += charged
  pair.runs += d.runs
  pair.balls += legal
  if (d.endsSwapped) swap(s)
  if (d.wicket) {
    s.wickets++
    bowler.wickets += Number(d.wicket.bowlerCredit)
    s.battingCard.find((b) => b.player === d.wicket!.player)!.out = d.wicket
    s.fall.push({ score: s.score, balls: s.balls, wicket: d.wicket })
  }
  const over = d.legal && s.balls % 6 === 0
  s.complete =
    s.balls === s.rules.overs * 6 || s.wickets === s.limit || (s.target !== null && s.score >= s.target)
  if (d.wicket && !s.complete) {
    const next = s.battingCard[s.next++]!
    next.entered = true
    if (d.wicket.player === s.striker) s.striker = next.player
    else s.nonStriker = next.player
    s.partnerships.push(partnership(s.striker, s.nonStriker))
  }
  if (over) {
    if (!s.overCost) bowler.maidens++
    s.overCost = 0
    s.previousBowler = f.bowler
    s.currentBowler = ''
    swap(s)
  }
  s.history.push({ facts: f, decision: d, score: s.score, balls: s.balls })
  check(
    s.score === s.battingCard.reduce((n, b) => n + b.runs, 0) + sumExtras(s.extras),
    'Unbalanced scorecard'
  )
  return over
}
export function scorecard(s: Innings) {
  const remaining = s.rules.overs * 6 - s.balls
  return {
    ...s,
    overs: notation(s.balls),
    runRate: s.balls ? (6 * s.score) / s.balls : 0,
    requiredRate: s.target === null || s.complete ? null : (6 * (s.target - s.score)) / remaining,
    outsideLimit: fieldLimit(s.rules, s.balls),
    bowlingCard: s.bowlingCard.map((b) => ({ ...b, overs: notation(b.balls) }))
  }
}
