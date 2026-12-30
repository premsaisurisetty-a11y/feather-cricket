import { adjudicate } from './adjudication'
import {
  check,
  validateTeams,
  validateRules,
  tieRules,
  type CompetitionRules,
  type Team
} from './competition'
import { apply, eligible, innings, scorecard, type Innings } from './innings'
import type { Context, DeliveryFacts } from './facts'

type Stage =
  | 'MATCH_SETUP'
  | 'TOSS'
  | 'TEAM_CONFIRMATION'
  | 'INNINGS_START'
  | 'DELIVERY_PREPARATION'
  | 'DELIVERY_ACTIVE'
  | 'DELIVERY_RESOLUTION'
  | 'SCORE_UPDATE'
  | 'OVER_COMPLETE'
  | 'WICKET_REPLACEMENT'
  | 'INNINGS_COMPLETE'
  | 'INNINGS_BREAK'
  | 'MATCH_COMPLETE'
  | 'RESULTS'
type Result = {
  id: string
  kind: 'runs' | 'wickets' | 'tie' | 'abandoned'
  winner: string | null
  margin: number
  round: number
}
function resolveResult(id: string, s: Innings, r: CompetitionRules): Result | null {
  const base = { id: id + '/result', round: s.round }
  if (s.score >= s.target!)
    return { ...base, kind: 'wickets', winner: s.batting, margin: s.limit - s.wickets }
  const margin = s.target! - 1 - s.score
  if (margin) return { ...base, kind: 'runs', winner: s.fielding, margin }
  if (r.superOvers === 'repeat' || s.round < r.superOvers) return null
  return { ...base, kind: 'tie', winner: null, margin: 0 }
}

export class MatchManager {
  private readonly rules: CompetitionRules
  private readonly teams: [Team, Team]
  private trace: Stage[] = ['MATCH_SETUP']
  private paused = false
  private result: Result | null = null
  private tossRecord: { winner: string; choice: 'bat' | 'bowl' } | null = null
  private cards: Innings[] = []
  private active: Context | null = null
  private first = 0
  private get current() {
    return this.cards.at(-1)!
  }
  get stage() {
    return this.trace.at(-1)!
  }
  private enter(state: Stage) {
    this.trace.push(state)
  }
  private require(...stages: Stage[]) {
    check(!this.paused && stages.includes(this.stage), 'Invalid match transition')
  }
  constructor(
    readonly id: string,
    teams: [Team, Team],
    rules: CompetitionRules
  ) {
    check(typeof id === 'string' && id.trim(), 'Invalid match ID')
    validateRules(rules)
    validateTeams(teams, rules)
    this.rules = structuredClone(rules)
    this.teams = structuredClone(teams)
  }
  setup() {
    this.require('MATCH_SETUP')
    this.enter('TOSS')
  }
  toss(winner: string, choice: 'bat' | 'bowl') {
    this.require('TOSS')
    const index = this.teams.findIndex((t) => t.id === winner)
    check(index >= 0 && (choice === 'bat' || choice === 'bowl'), 'Invalid toss')
    this.tossRecord = { winner, choice }
    this.first = choice === 'bat' ? index : 1 - index
    this.enter('TEAM_CONFIRMATION')
  }
  confirm() {
    this.require('TEAM_CONFIRMATION')
    this.enter('INNINGS_START')
  }
  startInnings() {
    this.require('INNINGS_START', 'INNINGS_BREAK')
    const n = this.cards.length
    const round = Math.floor(n / 2)
    if (n) this.enter('INNINGS_START')
    // The last chasing side bats first in each successive tie-break.
    const index = (this.first + round + (n % 2)) % 2
    this.cards.push(
      innings(
        this.id + '/i' + (n + 1),
        this.teams[index]!,
        this.teams[1 - index]!,
        round ? tieRules(this.rules) : this.rules,
        n % 2 ? this.current.score + 1 : null,
        round
      )
    )
    this.enter('DELIVERY_PREPARATION')
  }
  prepare(bowler: string) {
    this.require('DELIVERY_PREPARATION')
    const s = this.current
    check(eligible(s, bowler), 'Ineligible bowler')
    const sequence = s.history.length + 1
    this.active = {
      matchId: this.id,
      inningsId: s.id,
      deliveryId: s.id + '/d' + sequence,
      sequence,
      bowler,
      striker: s.striker,
      nonStriker: s.nonStriker,
      freeHit: s.freeHit
    }
    this.enter('DELIVERY_ACTIVE')
    return { ...this.active }
  }
  resolve(input: DeliveryFacts) {
    this.require('DELIVERY_ACTIVE')
    const f = structuredClone(input)
    const s = this.current
    const fielders = this.teams.find(({ id }) => id === s.fielding)!.order
    for (const e of f.events)
      if ((e.kind === 'catch' || e.kind === 'break') && e.fielder !== undefined)
        check(fielders.includes(e.fielder), 'Fielder is outside the defending XI')
    const d = adjudicate(
      f,
      this.active!,
      s.rules,
      s.balls,
      s.target === null ? Infinity : s.target - s.score
    )
    this.enter('DELIVERY_RESOLUTION')
    this.active = null
    const over = apply(s, f, d)
    this.enter('SCORE_UPDATE')
    if (s.complete) {
      this.enter('INNINGS_COMPLETE')
      if (this.cards.length % 2 === 0) this.result = resolveResult(this.id, s, this.rules)
      if (this.result) this.finish()
      else this.enter('INNINGS_BREAK')
    } else {
      if (d.wicket) this.enter('WICKET_REPLACEMENT')
      if (over) this.enter('OVER_COMPLETE')
      this.enter('DELIVERY_PREPARATION')
    }
    return structuredClone(d)
  }
  private finish() {
    this.enter('MATCH_COMPLETE')
    this.enter('RESULTS')
  }
  pause() {
    check(!this.paused && !this.result, 'Cannot pause')
    this.paused = true
  }
  resume() {
    check(this.paused, 'Not paused')
    this.paused = false
  }
  abandon() {
    check(!this.result, 'Already finished')
    this.paused = false
    this.active = null
    this.result = {
      id: this.id + '/result',
      kind: 'abandoned',
      winner: null,
      margin: 0,
      round: this.current?.round ?? 0
    }
    this.finish()
  }
  replay(deliveryId: string) {
    for (const s of this.cards) {
      const entry = s.history.find((h) => h.facts.deliveryId === deliveryId)
      if (entry) return structuredClone(entry)
    }
    throw Error('Unknown delivery')
  }
  snapshot() {
    return structuredClone({
      id: this.id,
      rules: this.rules,
      teams: this.teams,
      toss: this.tossRecord,
      stage: this.stage,
      paused: this.paused,
      trace: this.trace,
      active: this.active,
      innings: this.cards.map(scorecard),
      result: this.result
    })
  }
}
