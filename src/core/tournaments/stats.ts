import type { MatchManager } from '../rules/match'
import type { PointsPolicy } from './config'

export type Snapshot = ReturnType<MatchManager['snapshot']>
export type MatchResult = NonNullable<Snapshot['result']>
export interface InningsRate {
  team: string
  runs: number
  balls: number
  quota: number
  allOut: boolean
}
interface PlayerTotals {
  id: string
  matches: number
  runs: number
  balls: number
  outs: number
  fours: number
  sixes: number
  wickets: number
  bowlingBalls: number
  conceded: number
  catches: number
  runOuts: number
}
export interface FixtureSummary {
  result: MatchResult
  teams: string[]
  regulation: InningsRate[]
  tiebreaks: { round: number; innings: InningsRate[] }[]
  players: PlayerTotals[]
}
export const emptyPlayer = (id: string): PlayerTotals => ({
  id, matches: 0, runs: 0, balls: 0, outs: 0, fours: 0, sixes: 0, wickets: 0,
  bowlingBalls: 0, conceded: 0, catches: 0, runOuts: 0
})

export function summarize(snapshot: Snapshot): FixtureSummary {
  const players = new Map<string, PlayerTotals>(snapshot.teams.flatMap(({ order }) =>
    order.map((id) => [id, { ...emptyPlayer(id), matches: 1 }])))
  const regulation: InningsRate[] = []
  const tiebreaks: FixtureSummary['tiebreaks'] = []
  for (const card of snapshot.innings) {
    const rate = {
      team: card.batting, runs: card.score, balls: card.balls,
      quota: card.rules.overs * 6, allOut: card.wickets === card.limit
    }
    if (card.round) {
      const round = tiebreaks.find((entry) => entry.round === card.round)
      if (round) round.innings.push(rate)
      else tiebreaks.push({ round: card.round, innings: [rate] })
      continue
    }
    regulation.push(rate)
    for (const b of card.battingCard) {
      const p = players.get(b.player)!
      p.runs += b.runs
      p.balls += b.balls
      p.fours += b.fours
      p.sixes += b.sixes
      p.outs += Number(!!b.out)
    }
    for (const b of card.bowlingCard) {
      const p = players.get(b.player)!
      p.bowlingBalls += b.balls
      p.conceded += b.runs
      p.wickets += b.wickets
    }
    const fielders = snapshot.teams.find((team) => team.id === card.fielding)!.order
    for (const { facts, decision } of card.history) {
      const kind = decision.wicket?.kind
      if (kind !== 'caught' && kind !== 'runOut') continue
      const actor = facts.events.find((event) => event.tick === decision.deadTick &&
        (kind === 'caught' ? event.kind === 'catch' && event.controlled && event.fair :
          event.kind === 'break' && event.fair && (event.by === 'fielder' || event.by === 'keeper')))
      if (actor && 'fielder' in actor && actor.fielder && fielders.includes(actor.fielder)) {
        const p = players.get(actor.fielder)!
        if (kind === 'caught') p.catches++
        else p.runOuts++
      }
    }
  }
  return { result: snapshot.result!, teams: snapshot.teams.map((t) => t.id), regulation, tiebreaks, players: [...players.values()] }
}

export function playerTable(summaries: readonly FixtureSummary[]) {
  const players = new Map<string, PlayerTotals>()
  for (const summary of summaries) {
    if (summary.result.kind === 'abandoned') continue
    for (const line of summary.players) {
      const total = players.get(line.id) ?? emptyPlayer(line.id)
      for (const key of Object.keys(total) as (keyof PlayerTotals)[])
        if (key !== 'id') total[key] += line[key]
      players.set(line.id, total)
    }
  }
  return [...players.values()].map((p) => ({
    ...p,
    average: p.outs ? p.runs / p.outs : null,
    strikeRate: p.balls ? 100 * p.runs / p.balls : null,
    economy: p.bowlingBalls ? 6 * p.conceded / p.bowlingBalls : null,
    bowlingAverage: p.wickets ? p.conceded / p.wickets : null
  })).sort((a, b) => b.runs - a.runs || b.wickets - a.wickets || a.id.localeCompare(b.id))
}

export function netRunRate(scored: number, faced: number, conceded: number, bowled: number) {
  return (faced ? 6 * scored / faced : 0) - (bowled ? 6 * conceded / bowled : 0)
}
export function standings(ids: readonly string[], summaries: readonly FixtureSummary[], policy: PointsPolicy) {
  const rows = ids.map((id, seed) => ({
    id, seed, played: 0, won: 0, lost: 0, tied: 0, abandoned: 0, points: 0,
    scored: 0, conceded: 0, faced: 0, bowled: 0, nrr: 0
  }))
  const lookup = new Map(rows.map((row) => [row.id, row]))
  for (const { result, teams, regulation } of summaries) {
    for (const id of teams) {
      const row = lookup.get(id)!
      row.played++
      if (result.kind === 'abandoned') {
        row.abandoned++
        row.points += policy.abandoned
        continue
      }
      if (result.winner === row.id) {
        row.won++
        row.points += policy.win
      } else if (result.kind === 'tie') {
        row.tied++
        row.points += policy.tie
      } else {
        row.lost++
        row.points += policy.loss
      }
      const card = regulation.find((entry) => entry.team === id)!
      const conceded = regulation.find((entry) => entry.team !== id)!
      row.scored += card.runs
      row.conceded += conceded.runs
      row.faced += card.allOut ? card.quota : card.balls
      row.bowled += conceded.allOut ? conceded.quota : conceded.balls
    }
  }
  for (const r of rows) r.nrr = netRunRate(r.scored, r.faced, r.conceded, r.bowled)
  return rows.sort((a, b) => b.points - a.points || b.nrr - a.nrr || a.seed - b.seed)
}
