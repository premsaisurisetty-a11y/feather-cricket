import { air, inside, validateConditions, type Boundary, type Conditions } from '../environment'
import { acceleration, powerFor } from '../power/abilities'
import { chargeFor, PowerMeter, type PowerAction } from '../power/meter'
import { advance, dt, scripts, type Point } from '../ball'
import { Bowling, centreTick, runTicks } from '../bowling'
import { deliveries } from '../delivery'
import { entryLineup, type CareerEntry } from '../career/profile'
import type { Config } from '../../characters/rig'
import { club, clubs, player } from '../teams/clubs'
import { lineup, matchup, type Lineup } from '../teams/lineup'
import { batting, bowling } from '../teams/players'
import { Practice, timing, type Plan } from '../practice'
import { MatchManager } from '../rules/match'
import { preset, type Format, type CompetitionRules } from '../rules/competition'
import { eligible } from '../rules/innings'
import type { Context, DeliveryFacts, Event } from '../rules/facts'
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
  featherPower?: boolean
  environment?: Conditions
  matchId?: string
  computerOnly?: boolean
  localVersus?: boolean
  preferredBowler?: string
  career?: CareerEntry
  careerLook?: Partial<Config>
  trainingSide?: 'bat' | 'bowl'
  challenge?: {
    deliveries: readonly number[]
    formation?: Formation
    effort?: number
  }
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
  readonly powers: ReadonlyMap<string, PowerMeter>
  readonly conditions: Conditions | undefined
  readonly air
  readonly kits
  readonly opponent: string
  readonly winner: string
  readonly opponentChoice: 'bat' | 'bowl'
  phase: Phase = 'Toss'
  snapshot: ReturnType<MatchManager['snapshot']>
  profile = (id: string) => this.options.career?.player.id === id ? this.options.career.player : player(id)
  get card() {
    return this.snapshot.innings.at(-1)!
  }
  get batting() {
    return this.card.batting === this.options.team
  }
  private get cpuBowls() {
    return !this.options.localVersus && (this.batting || this.options.computerOnly === true)
  }
  private get cpuBats() {
    return !this.options.localVersus && (!this.batting || this.options.computerOnly === true)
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
  private firstBounce: Point | undefined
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
    readonly rope: Boundary = 57,
    rules: CompetitionRules = preset(options.format)
  ) {
    if (options.localVersus && (options.computerOnly || options.challenge || options.career || options.trainingSide || options.autoRun))
      throw Error('Local players require manual batting, bowling and running')
    this.conditions = options.environment ? structuredClone(options.environment) : undefined
    if (this.conditions) validateConditions(this.conditions)
    this.air = this.conditions ? air(this.conditions) : undefined
    this.random = new Random(options.seed)
    this.cpu = skill(options.level)
    this.opponent = options.opponent ?? teams.find((t) => t !== options.team)!
    const home = structuredClone(options.career ? entryLineup(options.career) : options.selection ?? lineup(club(options.team)))
    if (home.id !== options.team) throw Error('Lineup belongs to another club')
    const away = lineup(club(this.opponent))
    this.selections = [home, away]
    this.powers = new Map(
      this.selections.map(({ id }) => [id, new PowerMeter(powerFor(id), options.featherPower === true)])
    )
    const fixture = matchup(home, away, rules, options.career?.player)
    if (options.preferredBowler && !fixture.teams[0].bowlers.includes(options.preferredBowler))
      throw Error('Ineligible preferred bowler')
    this.kits = fixture.kits
    this.match = new MatchManager(options.matchId ?? 'quick-' + options.seed, fixture.teams, rules)
    this.match.setup()
    this.winner = this.random.next() < 0.5 ? options.team : this.opponent
    this.opponentChoice = this.random.next() < 0.55 ? 'bowl' : 'bat'
    this.snapshot = this.match.snapshot()
  }
  toss(choice: 'bat' | 'bowl', agreedWinner?: string) {
    if (this.phase !== 'Toss') return
    const training = this.options.trainingSide ?? (this.options.challenge ? 'bat' : undefined)
    this.match.toss(
      training ? this.options.team : this.options.localVersus ? agreedWinner ?? this.winner : this.winner,
      training ?? (this.options.localVersus || this.winner === this.options.team ? choice : this.opponentChoice)
    )
    this.match.confirm()
    this.start()
  }
  private start() {
    this.match.startInnings()
    this.snapshot = this.match.snapshot()
    this.last = undefined
    if (this.options.localVersus) {
      this.positions.clear()
      this.formation = 'Balanced'
      this.plan = { stroke: 'Straight drive', aim: 0, power: 1, hand: 1 }
    }
    this.prepare()
  }
  next() {
    if (this.paused) return
    if (this.phase === 'Break' && !this.options.challenge) this.start()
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
    const custom = this.options.career?.player
    const preferred = !this.batting ? this.options.preferredBowler ?? custom?.id : undefined
    const id = preferred && available.includes(preferred) ? preferred :
      available.sort((a, b) => rank(b) - rank(a))[0]!
    this.context = this.match.prepare(id)
    this.runners = new Running(s.striker, s.nonStriker, this.energy, (id) => this.profile(id).ratings)
    this.bowl = new Bowling(bowling(this.profile(id).ratings), Math.floor(this.random.next() * 2147483647))
    this.bowl.energy = this.energy.get(id) ?? 100
    this.bowl.start()
    if (custom && id === custom.id) {
      const variation = ['Fast seam', 'Medium pace', 'Swing', 'Out-swing', 'Off-spin', 'Wrist spin'].indexOf(custom.style)
      this.bowl.select(variation)
    }
    if (custom) this.plan.hand = s.striker === custom.id && custom.bat === 'Left' ? -1 : 1
    this.shot = undefined
    this.firstBounce = undefined
    this.events = []
    this.tick = 0
    this.aiShot = undefined
    this.pendingRun = this.override = this.wide = this.frontFoot = false
    this.heldAdvance = 0
    this.phase = 'Prepare'
    const previous = this.positions
    this.arrange(
      this.options.challenge?.formation ??
      (this.cpuBowls ? formationAI(this.situation, this.cpu, this.random) : this.formation)
    )
    if (!this.cpuBowls) for (const [index, p] of previous) this.place(index, p.x, p.z)
    if (this.cpuBowls) {
      const ai = bowlAI(
        this.situation,
        this.cpu,
        this.random,
        this.previous,
        this.bowl.energy,
        this.formation
      )
      const profile = this.options.challenge
      const index = profile ? profile.deliveries[(s.history.length + s.round) % profile.deliveries.length]! : ai.index
      const delivery = deliveries[index]!
      const original = deliveries[ai.index]!
      this.bowl.select(index)
      if (profile)
        this.bowl.move(delivery.line + (ai.aim.x - original.line) * 0.65, delivery.length + (ai.aim.z - original.length) * 0.35)
      else this.bowl.move(ai.aim.x, ai.aim.z)
      this.previous = index
      this.bowl.power = profile?.effort ?? ai.power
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
      layout(name, this.card.outsideLimit, this.rope),
      this.cpuBowls ? this.cpu : skill('Normal'),
      new Random(this.bowl.seed),
      this.cpuBowls || this.options.autoField,
      this.rope,
      this.conditions,
      this.air,
      (id) => this.profile(id).ratings,
      this.options.localVersus === true
    )
    this.outside = this.field.outside
  }
  place(index: number, x: number, z: number) {
    if (
      this.phase !== 'Prepare' ||
      (!this.options.localVersus && this.batting) ||
      !Number.isInteger(index) ||
      index < 2 ||
      index >= 11 ||
      !Number.isFinite(x + z)
    )
      return false
    const p = this.field.players[index]!
    const radius = Math.hypot(x, z)
    if (
      !inside({ x, z }, this.rope, 0.5) ||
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
    if (this.options.featherPower) this.useCpuPower()
  }
  powerAction(team = this.options.team): PowerAction {
    const power = this.powers.get(team)
    const action = {
      delivery: this.context?.deliveryId ?? '',
      team,
      player: '',
      tick: this.tick,
      blocked: 'Wait for live play'
    }
    if (!power || !this.context || !this.moving || this.paused) return action
    const batting = this.card.batting === team
    const fielding = this.card.fielding === team
    const modifier = power.ability.modifier
    if (modifier.kind === 'bat' && batting) {
      action.player = this.context.striker
      if (this.phase !== 'Batting' || this.shot?.swing) action.blocked = 'Activate before swinging'
      else if (modifier.defence && (this.options.localVersus || team === this.options.team) && !this.options.computerOnly && this.plan.stroke !== 'Defensive block')
        action.blocked = 'Select Defensive block'
      else action.blocked = ''
    } else if (modifier.kind === 'bowl' && fielding) {
      action.player = this.context.bowler
      if (this.phase !== 'Run-up') action.blocked = 'Activate during run-up'
      else if (modifier.spin && !this.bowl.delivery.spin) action.blocked = 'Select a spin delivery'
      else if (modifier.pace && (this.bowl.delivery.spin || this.bowl.energy < 16))
        action.blocked = 'Needs a seam delivery and 16 stamina'
      else action.blocked = ''
    } else if (modifier.kind === 'run' && batting) {
      action.player = this.context.striker
      action.blocked =
        this.phase === 'Fielding' && (this.runners.active || this.runners.calls) && !this.runners.back
          ? ''
          : 'Call a run first'
    } else if (modifier.kind === 'field' && fielding) {
      const ball = this.shot?.ball
      const fielder = this.field.selected
      action.player = fielder.id
      if (
        this.phase === 'Fielding' &&
        ball &&
        this.shot?.impact &&
        this.field.age > 0 &&
        this.field.holder < 0 &&
        !this.field.flying &&
        !this.field.throws &&
        !fielder.cooldown
      ) {
        action.blocked = modifier.aerial
          ? !ball.grounded && ball.y < 4
            ? ''
            : 'Wait for an aerial chance'
          : ball.y < 0.35
            ? ''
            : 'Wait for a ground ball'
      } else action.blocked = 'Wait for a live fielding chance'
    } else action.blocked = batting ? 'Available when bowling or fielding' : 'Available when batting'
    return action
  }
  activatePower(team = this.options.team) {
    return this.triggerPower(this.options.localVersus ? team : this.options.team)
  }
  private triggerPower(team: string) {
    const meter = this.powers.get(team)
    if (!meter) return 'Wrong franchise'
    const reason = meter.activate(this.powerAction(team))
    if (!reason) {
      const modifier = meter.ability.modifier
      if (modifier.kind === 'bowl') this.bowl.releasePower = modifier
      if (modifier.kind === 'bat') this.shot!.boost = modifier
    }
    return reason
  }
  private useCpuPower() {
    if (this.options.localVersus) return
    this.tryCpuPower(this.opponent)
    if (this.options.computerOnly) this.tryCpuPower(this.options.team)
  }
  private tryCpuPower(team: string) {
    const meter = this.powers.get(team)!
    if (meter.percent < meter.ability.cost || meter.active || meter.cooldown) return
    const action = this.powerAction(team)
    if (action.blocked || !action.player) return
    const kind = meter.ability.modifier.kind
    const game = this.situation
    const pressure = game.rate > 6 || game.remaining <= 5 || game.wickets <= 2
    if (
      kind === 'bat' &&
      (!this.aiShot ||
        (meter.ability.modifier.kind === 'bat' &&
          meter.ability.modifier.defence &&
          this.aiShot.plan.stroke !== 'Defensive block'))
    )
      return
    if (
      kind === 'field' &&
      distance(this.field.selected, this.shot!.ball) > (this.cpu.precision > 0.65 ? 4 : 2.5)
    )
      return
    const scoreClose = this.card.target === null || this.card.target - this.card.score >= 2
    if ((pressure && scoreClose) || this.cpu.precision > 0.65 || game.recent >= 6)
      this.triggerPower(team)
  }
  release() {
    if (this.phase !== 'Run-up' || this.bowl.state !== 'RELEASE_WINDOW' || this.paused) return
    this.releaseDelta = this.bowl.age - centreTick
    this.bowl.confirm()
    this.launch()
  }
  private launch() {
    this.phase = 'Batting'
    if (this.bowl.releasePower) this.powers.get(this.card.fielding)!.applied()
    this.energy.set(this.context.bowler, Math.min(100, this.bowl.energy + this.bowl.bowler.recovery))
    this.shot = new Practice(
      scripts[0],
      this.rope,
      'standard',
      this.situation.order % 3 === 1 ? 'technical' : 'balanced',
      this.bowl.ball!,
      batting(this.profile(this.context.striker).ratings),
      this.conditions,
      this.air
    )
    this.frontFoot = this.field.players[0]!.z < 8.84
  }
  swing() {
    if ((this.options.localVersus || this.batting) && this.phase === 'Batting' && !this.paused) this.shot!.play(this.plan)
  }
  call(cancel = false) {
    if ((!this.options.localVersus && !this.batting) || this.paused || this.phase !== 'Fielding') return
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
    const facts: DeliveryFacts = {
      ...this.context,
      release: {
        tick: 0,
        wide: this.wide,
        frontFoot: this.frontFoot,
        noBall: false,
        outside: this.outside,
        ...(this.options.career ? { spin: this.bowl.delivery.spin !== 0 } : {})
      },
      events: [...this.events, { kind: 'dead', tick: this.tick * 10 + 9 }]
    }
    const d = this.match.resolve(facts)
    if (this.options.featherPower) {
      const grade = this.shot?.swing ? timing(this.shot.swing.delta) : ''
      const error = this.firstBounce ? distance(this.firstBounce, this.bowl.aim) : Infinity
      const reward = chargeFor(
        facts,
        d,
        grade,
        error,
        ['Save', 'Slide', 'Dive', 'Stop', 'Direct hit'].includes(this.field.action)
      )
      this.powers.get(this.card.batting)!.resolve(facts.deliveryId, reward.batting)
      this.powers.get(this.card.fielding)!.resolve(facts.deliveryId, reward.fielding)
    }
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
      (this.cpuBats || this.options.autoRun) &&
      this.field.age >= (this.cpuBats ? this.cpu.delay : 12) &&
      safeCall(r, this.field.returnTime, this.situation, this.cpuBats ? this.cpu : skill('Normal'))
    )
      r.call()
    if (!r.active && r.calls && !r.turning && !this.pendingRun) {
      this.events.push({ kind: 'attempt', tick: t })
      this.pendingRun = true
    }
    if (
      this.cpuBats &&
      r.active &&
      this.field.flying &&
      Math.max(r.eta('striker'), r.eta('nonStriker')) < 0.32
    )
      r.dive()
    const power = this.options.featherPower ? this.powers.get(this.card.batting) : undefined
    const modifier = power?.modifier(this.context.deliveryId, this.tick)
    if (modifier?.kind === 'run' && power?.active && (r.active || r.calls)) {
      const boost = acceleration(modifier, this.tick - power.active.tick, power.ability.ticks)
      for (const runner of r.pair) {
        runner.boost = r.back ? 0 : boost
        runner.boostFatigue = modifier.curve === 'burst' ? 1.18 : 1
      }
      if (!r.back && !r.turning && r.pair.some((runner) => runner.energy > 0)) power.applied()
    } else if (power)
      for (const runner of r.pair) {
        runner.boost = 0
        runner.boostFatigue = 1
      }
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
        if (this.cpuBowls && p.age >= this.releaseAt) {
          this.release()
          return
        }
        if (p.age === 2 * centreTick - 1) {
          if (this.options.localVersus) return
          this.releaseDelta = centreTick
        }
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
      if (this.cpuBats) {
        if (this.tick === this.cpu.delay)
          this.aiShot = batAI(b, this.field.players, this.situation, this.cpu, this.random)
        if (this.options.featherPower && !shot.swing) this.useCpuPower()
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
        (point) => {
          if (this.options.featherPower && !shot.impact) this.firstBounce ??= point
          this.events.push({ kind: 'ground', tick: t })
        },
        () => {
          if (shot.powerApplied) this.powers.get(this.card.batting)!.applied()
          this.events.push({ kind: 'bat', tick: t })
        }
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
      const event = advance(
        b,
        this.rope,
        undefined,
        'standard',
        () => this.events.push({ kind: 'ground', tick: t }),
        this.conditions,
        this.air
      )
      if (event === 'Four' || event === 'Six') {
        this.events.push({ kind: 'boundary', tick: t + 1, crossed: r.crossed })
        this.finish()
        return
      }
      if (event === 'Stumps') {
        const end = b.z < 0 ? 'striker' : 'nonStriker'
        if (this.field.throws) this.events.push(...r.evidence(end, t + 1, 'fielder', this.field.thrower))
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
    if (this.options.featherPower) {
      this.useCpuPower()
      const meter = this.powers.get(this.card.fielding)!
      const mod = meter.modifier(this.context.deliveryId, this.tick)
      this.field.power =
        mod?.kind === 'field' && meter.active ? { ...mod, player: meter.active.player } : undefined
    }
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
    if (this.field.powerApplied) this.powers.get(this.card.fielding)!.applied()
    if (done || this.field.age >= 1800) this.finish()
  }
}
