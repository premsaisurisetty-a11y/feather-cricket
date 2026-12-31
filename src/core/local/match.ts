import { QuickMatch, defaults } from '../quick/game'
import { formations, type Formation } from '../quick/field'
import { clamp, deliveries } from '../delivery'
import { strokes, type Plan, type Stroke } from '../practice'
import { check, integer, type Format } from '../rules/competition'
import { club } from '../teams/clubs'
import { getVenue, type Venue } from '../venues'
import type { Conditions } from '../environment'
import { LocalInputRouter, seats, type Intent, type Pair, type Profile, type Seat } from './input'

export interface LocalOptions {
  teams: Pair<string>
  names: Pair<string>
  profiles: Pair<Profile>
  mode: 'keyboard' | 'pass'
  format: Format
  venue: string
  conditions: Conditions
  seed: number
  featherPower: boolean
  assisted: boolean
}
const strokeNames = Object.keys(strokes) as Stroke[]
const formationNames = Object.keys(formations) as Formation[]
const other = (seat: Seat): Seat => seat === 0 ? 1 : 0
export class LocalMatch {
  readonly game: QuickMatch
  readonly router: LocalInputRouter
  readonly venue: Venue
  readonly options: LocalOptions
  readonly tossOwner: Seat
  readonly notices: Pair<string> = ['', '']
  readonly battingPlans: Pair<Plan> = [
    { stroke: 'Straight drive', aim: 0, power: 1, hand: 1 },
    { stroke: 'Straight drive', aim: 0, power: 1, hand: 1 }
  ]
  handoff: Seat | undefined
  paused = false
  private active: Seat | undefined
  private fieldTurn = 0
  private fieldDeadline = 0
  private lastPhase = ''
  private lastDelivery = ''
  private serial = 0
  private disposed = false

  constructor(options: LocalOptions, readonly agreedOpening?: Seat) {
    check(options.names.length === 2 && options.names.every((name) =>
      typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 24), 'Enter both player names')
    check(options.names[0].trim().toLowerCase() !== options.names[1].trim().toLowerCase(), 'Use distinct player names')
    check(options.teams.length === 2 && options.teams[0] !== options.teams[1], 'Choose two different franchises')
    check(options.mode === 'keyboard' || options.mode === 'pass', 'Unknown local mode')
    check(integer(options.seed, 0xffffffff), 'Invalid match seed')
    this.options = structuredClone(options)
    this.venue = getVenue(options.venue)
    this.game = new QuickMatch({
      ...defaults, team: options.teams[0], opponent: options.teams[1],
      autoField: options.assisted, autoRun: false, localVersus: true, format: options.format,
      featherPower: options.featherPower, seed: options.seed, matchId: 'local-' + options.seed,
      environment: { ...options.conditions, seed: options.seed }
    }, this.venue.boundary)
    this.tossOwner = agreedOpening ?? this.seat(this.game.winner)
    this.router = new LocalInputRouter(this.options.profiles, (seat, intent) => this.allowed(seat, intent))
    this.sync()
  }
  seat(id: string): Seat { return this.options.teams[0] === id ? 0 : 1 }
  get batting(): Seat { return this.game.phase === 'Toss' ? this.tossOwner : this.seat(this.game.card.batting) }
  get fielding(): Seat { return other(this.batting) }
  get controller() { return this.active }
  get advanceOwner(): Seat { return this.game.phase === 'Break' ? this.batting : this.fielding }
  get holding() { return this.paused || this.handoff !== undefined }
  get roleText() {
    if (this.game.phase === 'Toss') return this.agreedOpening === undefined ? 'Choose bat or bowl' : 'Confirm reversed batting order'
    if (this.game.phase === 'Break') return 'Start the next innings'
    if (this.game.phase === 'Review') return 'Review the delivery'
    if (this.game.phase === 'Prepare') return 'Set the delivery'
    if (this.game.phase === 'Run-up') return 'Release the ball'
    if (this.game.phase === 'Batting') return 'Set your shot and swing'
    if (this.game.phase === 'Fielding') return this.active === this.batting ? 'Control the runners' : 'Control the fielders'
    return 'Match complete'
  }
  choose(seat: Seat, choice: 'bat' | 'bowl') {
    if (this.disposed || this.holding || this.game.phase !== 'Toss' || seat !== this.tossOwner) return false
    if (this.agreedOpening !== undefined && choice !== 'bat') return false
    this.game.toss(choice, this.agreedOpening === undefined ? undefined : this.options.teams[seat])
    this.sync()
    return true
  }
  private cleanField(clearArmed: boolean) {
    const field = this.game.field
    if (!field) return
    field.steer = undefined
    if (clearArmed) {
      field.catchTicks = field.diveTicks = 0
      field.throwQueued = false
    }
  }
  clearInput() {
    this.touchSteering = false
    this.router.clear()
    this.cleanField(true)
  }
  setPaused(value: boolean) {
    this.clearInput()
    this.paused = value
  }
  acknowledge(seat: Seat) {
    if (this.disposed || this.paused || this.handoff !== seat) return false
    this.clearInput()
    this.handoff = undefined
    return true
  }
  private assign(seat: Seat | undefined) {
    if (this.active === seat) return
    this.active = seat
    this.clearInput()
    this.handoff = this.options.mode === 'pass' ? seat : undefined
    this.router.context('handoff/' + ++this.serial)
  }
  pass() {
    if (this.options.mode !== 'pass' || this.game.phase !== 'Fielding' || this.holding ||
      this.active === undefined || this.disposed) return false
    this.fieldTurn = 2
    this.assign(other(this.active))
    return true
  }
  sync() {
    const g = this.game
    const delivery = g.context?.deliveryId ?? ''
    if (g.phase !== this.lastPhase || delivery !== this.lastDelivery) {
      this.lastPhase = g.phase
      this.lastDelivery = delivery
      this.router.context(g.phase + '/' + delivery)
      this.cleanField(false)
      if (g.phase === 'Prepare') g.plan = this.battingPlans[this.batting]
      if (g.phase === 'Fielding') {
        this.fieldTurn = 0
        this.fieldDeadline = g.tick + 84
      }
      if (this.options.mode === 'pass') {
        const owner = g.phase === 'Toss' ? this.tossOwner : g.phase === 'Batting' ? this.batting :
          g.phase === 'Result' ? undefined : ['Break', 'Review'].includes(g.phase) ? this.advanceOwner : this.fielding
        this.assign(owner)
      }
    }
    if (this.options.mode === 'pass' && g.phase === 'Fielding' &&
      this.fieldTurn === 0 && g.tick >= this.fieldDeadline && !this.holding) {
      this.fieldTurn = 1
      this.assign(this.batting)
    }
  }
  allowed(seat: Seat, intent: Intent) {
    if (!seats.includes(seat) || this.disposed || this.holding ||
      (this.options.mode === 'pass' && this.active !== seat)) return false
    const { phase, bowl, shot, field } = this.game
    const fielding = seat === this.fielding
    const command = intent.type
    if (command === 'play') {
      if (phase === 'Prepare') return fielding
      if (phase === 'Run-up') return fielding && bowl.state === 'RELEASE_WINDOW'
      if (phase === 'Batting') return !fielding && !shot?.swing
      return (phase === 'Review' || phase === 'Break') && seat === this.advanceOwner
    }
    if (command === 'power') return !!this.options.featherPower &&
      ['Run-up', 'Batting', 'Fielding'].includes(phase)
    if (command === 'stroke') return !fielding && ['Prepare', 'Run-up', 'Batting'].includes(phase) && !shot?.swing
    if (command === 'effort' || command === 'less' || command === 'more' ||
      command === 'previous' || command === 'next')
      return fielding ? phase === 'Prepare' : ['Prepare', 'Run-up', 'Batting'].includes(phase) && !shot?.swing
    if (command === 'delivery' || command === 'target' || command === 'formation')
      return fielding && phase === 'Prepare'
    if (command === 'steer') return fielding && phase === 'Fielding' && field.holder < 0
    if (command === 'select' || command === 'fielder' || command === 'catch' || command === 'end' || command === 'throw')
      return fielding && (phase === 'Fielding' || (phase === 'Batting' && command !== 'throw'))
    if (command === 'run' || command === 'cancel') return !fielding && phase === 'Fielding'
    if (command === 'dive') return phase === 'Fielding' || (fielding && phase === 'Batting')
    if (['left', 'right', 'up', 'down'].includes(command))
      return fielding ? phase === 'Prepare' || phase === 'Fielding' :
        ['Prepare', 'Run-up', 'Batting'].includes(phase) && !shot?.swing
    return false
  }
  private apply(seat: Seat, intent: Intent) {
    const g = this.game
    const fielding = seat === this.fielding
    const plan = this.battingPlans[seat]
    const field = g.field
    const command = intent.type
    if (command === 'play') {
      if (g.phase === 'Prepare') g.begin()
      else if (g.phase === 'Run-up') g.release()
      else if (g.phase === 'Batting') g.swing()
      else g.next()
    } else if (command === 'power') {
      this.notices[seat] = g.activatePower(this.options.teams[seat])
    } else if (command === 'stroke') {
      const stroke = strokeNames[intent.value]
      if (stroke) plan.stroke = stroke
    } else if (command === 'delivery') g.bowl.select(intent.value)
    else if (command === 'formation') {
      const formation = formationNames[intent.value]
      if (formation) g.arrange(formation)
    } else if (command === 'target') {
      if (Number.isFinite(intent.x + intent.z)) g.bowl.move(intent.x, intent.z)
    } else if (command === 'steer') {
      if (Number.isFinite(intent.x + intent.z))
        field.steer = { x: clamp(intent.x, -1, 1), z: clamp(intent.z, -1, 1) }
    } else if (command === 'select' || command === 'fielder') {
      const index = intent.type === 'select' ? intent.value : (field.players.indexOf(field.selected) + 1) % 11
      if (integer(index, 10) && field.holder < 0) field.controlled = index
    } else if (command === 'previous' || command === 'next') {
      const delta = command === 'previous' ? -1 : 1
      if (fielding) g.bowl.select((g.bowl.index + delta + deliveries.length) % deliveries.length)
      else plan.stroke = strokeNames[(strokeNames.indexOf(plan.stroke) + delta + strokeNames.length) % strokeNames.length]!
    } else if (command === 'effort' || command === 'less' || command === 'more') {
      const effort = intent.type === 'effort' ? intent.value :
        (fielding ? g.bowl.power : plan.power) + (command === 'more' ? 0.05 : -0.05)
      if (Number.isFinite(effort)) {
        if (fielding) g.bowl.power = clamp(effort, 0, 1)
        else plan.power = clamp(effort, 0.5, 1.18)
      }
    } else if (command === 'run' || command === 'cancel') g.call(command === 'cancel')
    else if (command === 'catch') field.catchTicks = 160
    else if (command === 'throw') field.throwQueued = true
    else if (command === 'dive') {
      if (fielding) field.diveTicks = 60
      else g.runners.dive()
    } else if (command === 'end') {
      field.selectedEnd = field.selectedEnd === 'striker' ? 'nonStriker' :
        field.selectedEnd === 'nonStriker' ? undefined : 'striker'
    } else {
      const x = Number(command === 'left') - Number(command === 'right')
      const z = Number(command === 'down') - Number(command === 'up')
      if (fielding && g.phase === 'Prepare') g.bowl.move(g.bowl.aim.x + 0.14 * x, g.bowl.aim.z + 0.25 * z)
      else if (!fielding) plan.aim = clamp(plan.aim - 6 * x, -60, 60)
    }
  }
  beforeTick() {
    this.sync()
    if (this.disposed || this.holding) return false
    const g = this.game
    if (g.phase === 'Fielding') {
      const move = this.router.movement(this.fielding)
      if (move) g.field.steer = move
      else if (g.field.steer && !this.touchSteering) g.field.steer = undefined
    }
    this.router.flush(({ seat, intent }) => this.apply(seat, intent))
    this.sync()
    return !this.holding
  }
  private touchSteering = false
  steer(seat: Seat, movement?: { x: number; z: number }) {
    const field = this.game.field
    this.touchSteering = !!movement && this.router.submit(seat, { type: 'steer', ...movement })
    if (!this.touchSteering && field) field.steer = undefined
  }
  step() {
    if (this.beforeTick()) this.game.step()
    this.sync()
  }
  dispose() {
    this.disposed = true
    this.handoff = undefined
    this.clearInput()
  }
  get clubs() { return this.options.teams.map(club) }
}
