import { advance, dt, scripts } from '../ball'
import { Bowling, centreTick, runTicks } from '../bowling'
import { club, clubs, player } from '../teams/clubs'
import { lineup, matchup, type Lineup } from '../teams/lineup'
import { batting, bowling } from '../teams/players'
import { Practice, type Plan } from '../practice'
import { MatchManager } from '../rules/match'
import { preset, type Format, type CompetitionRules } from '../rules/competition'
import { eligible } from '../rules/innings'
import type { Context, Event } from '../rules/facts'
import type { Decision } from '../rules/adjudication'
import { Running } from './running'
import { Field, layout, distance, type Formation } from './field'
import { Random, skill, batAI, bowlAI, formationAI, safeCall, type Level, type Situation } from './ai'

export const teams = clubs.map((c) => c.id)
export type Options = {
  team: (typeof teams)[number]
  opponent?: string
  selection?: Lineup
  level: Level
  format: Format
  seed: number
  autoRun: boolean
  autoField: boolean
}
export const defaults: Options = {
  team: teams[0]!,
  level: 'Normal',
  format: 'Quick Cricket',
  seed: 51,
  autoRun: true,
  autoField: true
}
export type Phase =
  'Toss' | 'Prepare' | 'Run-up' | 'Batting' | 'Fielding' | 'Review' | 'Break' | 'Result'
export class QuickMatch {
  readonly match: MatchManager
  readonly random: Random
  readonly selections: Lineup[]
  readonly kits
  readonly opponent: string
  readonly winner: string
  readonly opponentChoice: 'bat' | 'bowl'
  phase: Phase = 'Toss'
  snapshot: ReturnType<MatchManager['snapshot']>
  get card() {
    return this.snapshot.innings.at(-1)!
  }
  get batting() {
    return this.card.batting === this.options.team
  }
  get moving() {
    return this.phase === 'Run-up' || this.phase === 'Batting' || this.phase === 'Fielding'
  }
  readonly energy = new Map<string, number>()
  context!: Context
  field!: Field
  runners!: Running
  bowl!: Bowling
  shot: Practice | undefined
  formation: Formation = 'Balanced'
  plan: Plan = { stroke: 'Straight drive', aim: 0, power: 1, hand: 1 }
  situation!: Situation
  aiShot: ReturnType<typeof batAI> | undefined
  last: Decision | undefined
  events: Event[] = []
  tick = 0
  previous = -1
  releaseAt = 0
  releaseDelta = 0
  frontFoot = false
  wide = false
  private positions = new Map<number, { x: number; z: number }>()
  private outside = 0
  private pendingRun = false
  private override = false
  private heldAdvance = 0
  private paused = false
  private readonly cpu
  constructor(
    readonly options: Options = { ...defaults },
    readonly rope = 57,
    rules: CompetitionRules = preset(options.format)
  ) {
    this.random = new Random(options.seed)
    this.cpu = skill(options.level)
    this.opponent = options.opponent ?? teams.find((t) => t !== options.team)!
    const home = structuredClone(options.selection ?? lineup(club(options.team)))
    if (home.id !== options.team) throw Error('Lineup belongs to another club')
    const away = lineup(club(this.opponent))
    this.selections = [home, away]
    const fixture = matchup(home, away, rules)
    this.kits = fixture.kits
    this.match = new MatchManager('quick-' + options.seed, fixture.teams, rules)
    this.match.setup()
    this.winner = this.random.next() < 0.5 ? options.team : this.opponent
    this.opponentChoice = this.random.next() < 0.55 ? 'bowl' : 'bat'
    this.snapshot = this.match.snapshot()
  }
  toss(choice: 'bat' | 'bowl') {
    if (this.phase !== 'Toss') return
    this.match.toss(this.winner, this.winner === this.options.team ? choice : this.opponentChoice)
    this.match.confirm()
    this.start()
  }
  private start() {
    this.match.startInnings()
    this.snapshot = this.match.snapshot()
    this.last = undefined
    this.prepare()
  }
  next() {
    if (this.paused) return
    if (this.phase === 'Break') this.start()
    else if (this.phase === 'Review') this.prepare()
  }
  private prepare() {
    const s = this.card
    const roster = this.snapshot.teams.find((t) => t.id === s.fielding)!
    const order = s.battingCard.findIndex((b) => b.player === s.striker)
    this.situation = {
      rate: s.requiredRate ?? 6,
      remaining: s.rules.overs * 6 - s.balls,
      wickets: s.limit - s.wickets,
      over: Math.floor(s.balls / 6),
      recent: s.history.slice(-6).reduce((n, h) => n + h.decision.runs, 0),
      order,
      freeHit: s.freeHit
    }
    const available = roster.bowlers.filter((id) => eligible(s, id))
    const rank = (id: string) =>
      (this.energy.get(id) ?? 100) +
      ((roster.order.indexOf(id) + order + this.situation.over) % 5) * this.cpu.tactics
    const id = available.sort((a, b) => rank(b) - rank(a))[0]!
    this.context = this.match.prepare(id)
    this.runners = new Running(s.striker, s.nonStriker, this.energy)
    this.bowl = new Bowling(bowling(player(id).ratings), Math.floor(this.random.next() * 2147483647))
    this.bowl.energy = this.energy.get(id) ?? 100
    this.bowl.start()
    this.shot = undefined
    this.events = []
    this.tick = 0
    this.aiShot = undefined
    this.pendingRun = this.override = this.wide = this.frontFoot = false
    this.heldAdvance = 0
    this.phase = 'Prepare'
    const previous = this.positions
    this.arrange(this.batting ? formationAI(this.situation, this.cpu, this.random) : this.formation)
    if (!this.batting) for (const [index, p] of previous) this.place(index, p.x, p.z)
    if (this.batting) {
      const ai = bowlAI(
        this.situation,
        this.cpu,
        this.random,
        this.previous,
        this.bowl.energy,
        this.formation
      )
      this.bowl.select(ai.index)
      this.bowl.move(ai.aim.x, ai.aim.z)
      this.previous = ai.index
      this.bowl.power = ai.power
      this.releaseAt = centreTick + ai.delta
    }
  }
  arrange(name: Formation) {
    if (this.phase !== 'Prepare') return
    this.positions = new Map()
    this.formation = name
    const team = this.snapshot.teams.find((t) => t.id === this.card.fielding)!
    const keeper = this.selections.find((l) => l.id === team.id)!.keeper
    const ids = [
      this.context.bowler,
      keeper,
      ...team.order.filter((id) => id !== this.context.bowler && id !== keeper)
    ]
    this.field = new Field(
      ids,
      layout(name, this.card.outsideLimit),
      this.batting ? this.cpu : skill('Normal'),
      new Random(this.bowl.seed),
      this.batting || this.options.autoField,
      this.rope
    )
    this.outside = this.field.outside
  }
  place(index: number, x: number, z: number) {
    if (
      this.phase !== 'Prepare' ||
      this.batting ||
      !Number.isInteger(index) ||
      index < 2 ||
      index >= 11 ||
      !Number.isFinite(x + z)
    )
      return false
    const p = this.field.players[index]!
    const radius = Math.hypot(x, z)
    if (
      radius >= this.rope - 0.5 ||
      (Math.abs(x) < 2 && Math.abs(z) < 15) ||
      this.field.players.some((q) => p !== q && distance(q, { x, z }) < 1)
    )
      return false
    const outside = this.outside - Number(Math.hypot(p.x, p.z) > 27.4) + Number(radius > 27.4)
    if (outside > this.card.outsideLimit) return false
    p.x = x
    p.z = z
    this.positions.set(index, { x, z })
    this.outside = outside
    return true
  }
  begin() {
    if (this.paused || this.phase !== 'Prepare') return
    const power = this.bowl.power
    if (this.bowl.state === 'DELIVERY_SELECTION') this.bowl.confirm()
    this.bowl.confirm()
    this.bowl.setPower(power * 100)
    this.bowl.confirm()
    this.phase = 'Run-up'
  }
  release() {
    if (this.phase !== 'Run-up' || this.bowl.state !== 'RELEASE_WINDOW' || this.paused) return
    this.releaseDelta = this.bowl.age - centreTick
    this.bowl.confirm()
    this.launch()
  }
  private launch() {
    this.phase = 'Batting'
    this.energy.set(this.context.bowler, Math.min(100, this.bowl.energy + this.bowl.bowler.recovery))
    this.shot = new Practice(
      scripts[0],
      this.rope,
      'standard',
      this.situation.order % 3 === 1 ? 'technical' : 'balanced',
      this.bowl.ball!,
      batting(player(this.context.striker).ratings)
    )
    this.frontFoot = this.field.players[0]!.z < 8.84
  }
  swing() {
    if (this.batting && this.phase === 'Batting' && !this.paused) this.shot!.play(this.plan)
  }
  call(cancel = false) {
    if (!this.batting || this.paused || this.phase !== 'Fielding') return
    this.override = true
    if (cancel) this.runners.cancel()
    else this.runners.call()
  }
  pause(value: boolean) {
    if (this.paused === value || this.phase === 'Result') return
    this.paused = value
    if (value) this.match.pause()
    else this.match.resume()
  }
  private finish() {
    if (!this.moving) return
    const d = this.match.resolve({
      ...this.context,
      release: {
        tick: 0,
        wide: this.wide,
        frontFoot: this.frontFoot,
        noBall: false,
        outside: this.outside
      },
      events: [...this.events, { kind: 'dead', tick: this.tick * 10 + 9 }]
    })
    this.last = d
    for (const r of this.runners.pair) this.energy.set(r.id, Math.min(100, r.energy + 2))
    this.snapshot = this.match.snapshot()
    this.phase = this.snapshot.result
      ? 'Result'
      : this.match.stage === 'INNINGS_BREAK'
        ? 'Break'
        : 'Review'
  }
  private run(t: number) {
    const r = this.runners
    if (
      !this.override &&
      (!this.batting || this.options.autoRun) &&
      this.field.age >= (this.batting ? 12 : this.cpu.delay) &&
      safeCall(r, this.field.returnTime, this.situation, this.batting ? skill('Normal') : this.cpu)
    )
      r.call()
    if (!r.active && r.calls && !r.turning && !this.pendingRun) {
      this.events.push({ kind: 'attempt', tick: t })
      this.pendingRun = true
    }
    if (
      !this.batting &&
      r.active &&
      this.field.flying &&
      Math.max(r.eta('striker'), r.eta('nonStriker')) < 0.32
    )
      r.dive()
    if (r.step() === 'run') {
      this.events.push({ kind: 'run', tick: t + 1 })
      this.pendingRun = false
    }
  }
  step() {
    if (this.paused || !this.moving) return
    if (this.phase === 'Run-up') {
      const p = this.bowl
      const bowler = this.field.players[0]!
      bowler.dz = -1
      bowler.z = p.state === 'RUN_UP' ? 14 - (4.4 * p.age) / runTicks : 9.6 - 0.009 * p.age
      if (p.state === 'RELEASE_WINDOW') {
        if (this.batting && p.age >= this.releaseAt) {
          this.release()
          return
        }
        if (p.age === 2 * centreTick - 1) this.releaseDelta = centreTick
      }
      p.step()
      if (p.state === 'BALL_RELEASED') this.launch()
      return
    }
    const shot = this.shot!,
      b = shot.ball
    const t = ++this.tick * 10
    const r = this.runners
    if (this.phase === 'Batting') {
      if (!this.batting) {
        if (this.tick === this.cpu.delay)
          this.aiShot = batAI(b, this.field.players, this.situation, this.cpu, this.random)
        if (!shot.swing && this.aiShot && this.tick >= this.cpu.delay + this.aiShot.wait)
          shot.play(this.aiShot.plan)
      }
      // A committed attacking swing steps beyond the crease until the recovery.
      if (
        shot.swing &&
        shot.swing.power >= 1 &&
        shot.swing.stroke !== 'Defensive block' &&
        shot.swing.stroke !== 'Straight drive'
      ) {
        r.pair[0].z = Math.min(-7.95, r.pair[0].z + 5 * dt)
        this.heldAdvance = 50
      }
      const event = shot.step(
        () => this.events.push({ kind: 'ground', tick: t }),
        () => this.events.push({ kind: 'bat', tick: t })
      )
      if (event === 'Stumps') {
        this.events.push({
          kind: 'break',
          by: 'ball',
          end: 'striker',
          phase: 'stroke',
          fair: true,
          crossed: false,
          tick: t + 1
        })
        this.finish()
        return
      }
      if (!shot.impact && b.z > -10.2) return
      this.wide = !shot.impact && (Math.abs(b.x) > 1.04 || b.y > 2.1)
      this.phase = 'Fielding'
    } else if (this.field.holder < 0 && !this.field.flying) {
      const event = advance(b, this.rope, undefined, 'standard', () =>
        this.events.push({ kind: 'ground', tick: t })
      )
      if (event === 'Four' || event === 'Six') {
        this.events.push({ kind: 'boundary', tick: t + 1, crossed: r.crossed })
        this.finish()
        return
      }
      if (event === 'Stumps') {
        const end = b.z < 0 ? 'striker' : 'nonStriker'
        if (this.field.throws) this.events.push(...r.evidence(end, t + 1, 'fielder'))
        else
          this.events.push({
            kind: 'break',
            by: 'ball',
            end,
            phase: 'stroke',
            fair: true,
            crossed: false,
            tick: t + 1
          })
        this.finish()
        return
      }
    }
    if (this.heldAdvance > 0) this.heldAdvance--
    else if (!r.active && !r.completed && r.pair[0].z > -9.1) r.pair[0].move(-1)
    this.run(t + 2)
    const airborne = !!shot.impact && !b.grounded && !this.field.throws
    const done = this.field.step(
      b,
      r,
      t + 5,
      this.events,
      airborne,
      this.frontFoot || this.context.freeHit
    )
    if (done || this.field.age >= 1800) this.finish()
  }
}
