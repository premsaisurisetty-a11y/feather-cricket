import { advance, type Ball, type Point } from './ball'
import {
  cost,
  deliveries,
  generate,
  prediction,
  standard,
  target,
  validate,
  type Bowler,
  type ReleasePower,
  type Target
} from './delivery'
export type Stage =
  | 'IDLE'
  | 'DELIVERY_SELECTION'
  | 'TARGET_SELECTION'
  | 'POWER_SELECTION'
  | 'RUN_UP'
  | 'RELEASE_WINDOW'
  | 'BALL_RELEASED'
  | 'BALL_IN_FLIGHT'
  | 'DELIVERY_RESOLUTION'
  | 'FEEDBACK'
  | 'READY_FOR_NEXT_DELIVERY'
export const runTicks = 72,
  centreTick = 54
type RecordEntry = {
  name: string
  grade: string
  speed: number
  aim: Target
  landing: Target | undefined
  error: number
  wicket: boolean
}
export class Bowling {
  private stage: Stage = 'IDLE'
  get state() {
    return this.stage
  }
  age = 0
  paused = false
  index = 0
  power = 0.75
  energy: number
  aim = target(0, 0)
  ball: Ball | undefined
  landing: Point | undefined
  bounceTick = -1
  wicket = false
  grade = ''
  speed = 0
  history: RecordEntry[] = []
  count = 0
  perfect = 0
  wickets = 0
  totalSpeed = 0
  totalError = 0
  assistance = true
  releasePower: ReleasePower | undefined
  get delivery() {
    return deliveries[this.index]!
  }
  constructor(
    readonly bowler: Bowler = standard,
    readonly seed = 73
  ) {
    validate(bowler)
    this.energy = bowler.stamina
  }
  private enter(state: Stage) {
    this.stage = state
    this.age = 0
  }
  start() {
    if (this.stage !== 'IDLE') return
    this.enter('DELIVERY_SELECTION')
    this.select(this.index)
  }
  select(index: number) {
    if (this.paused || !this.aiming || !Number.isInteger(index) || !deliveries[index]) return
    this.index = index
    this.aim = target(this.delivery.line, this.delivery.length)
  }
  get aiming() {
    return this.stage === 'DELIVERY_SELECTION' || this.stage === 'TARGET_SELECTION'
  }
  move(x: number, z: number) {
    if (this.paused || !this.aiming) return
    this.aim = target(x, z)
    this.enter('TARGET_SELECTION')
  }
  setPower(percent: number) {
    if (!this.paused && this.stage === 'POWER_SELECTION' && Number.isFinite(percent))
      this.power = Math.max(0, Math.min(100, percent)) / 100
  }
  preview() {
    return prediction(
      generate(this.delivery, this.aim, this.power, 0, this.energy, this.seed + this.count, this.bowler)
        .ball
    )
  }
  private release() {
    const shot = generate(
      this.delivery,
      this.aim,
      this.power,
      this.age - centreTick,
      this.energy,
      this.seed + this.count,
      this.bowler,
      this.releasePower
    )
    this.ball = shot.ball
    this.speed = shot.speed
    this.grade = shot.grade
    this.energy = Math.max(0, this.energy - cost(this.power) - (this.releasePower?.extraCost ?? 0))
    this.enter('BALL_RELEASED')
  }
  confirm() {
    if (this.paused) return
    switch (this.stage) {
      case 'DELIVERY_SELECTION':
        this.enter('TARGET_SELECTION')
        break
      case 'TARGET_SELECTION':
        this.enter('POWER_SELECTION')
        break
      case 'POWER_SELECTION':
        this.enter('RUN_UP')
        break
      case 'RELEASE_WINDOW':
        this.release()
        break
      case 'READY_FOR_NEXT_DELIVERY':
        this.energy = Math.min(this.bowler.stamina, this.energy + this.bowler.recovery)
        this.ball = this.landing = undefined
        this.grade = ''
        this.speed = 0
        this.wicket = false
        this.bounceTick = -1
        this.enter('DELIVERY_SELECTION')
        break
    }
  }
  get moving() {
    return (
      !this.paused &&
      !this.aiming &&
      !['IDLE', 'POWER_SELECTION', 'READY_FOR_NEXT_DELIVERY'].includes(this.stage)
    )
  }
  step() {
    if (!this.moving) return
    this.age++
    switch (this.stage) {
      case 'RUN_UP':
        if (this.age >= runTicks) this.enter('RELEASE_WINDOW')
        break
      case 'RELEASE_WINDOW':
        if (this.age >= centreTick * 2) this.release()
        break
      case 'BALL_RELEASED':
        this.enter('BALL_IN_FLIGHT')
        break
      case 'BALL_IN_FLIGHT': {
        const ball = this.ball!
        const event = advance(ball, 57, undefined, 'standard', (point) => {
          if (!this.landing) {
            this.landing = point
            this.bounceTick = this.age
          }
        })
        if (event || ball.z < -12 || this.age >= 300) {
          this.wicket = event === 'Stumps'
          this.enter('DELIVERY_RESOLUTION')
        }
        break
      }
      case 'DELIVERY_RESOLUTION': {
        const error = this.landing
          ? Math.hypot(this.landing.x - this.aim.x, this.landing.z - this.aim.z)
          : 0
        this.count++
        this.totalSpeed += this.speed
        this.totalError += error
        if (this.grade === 'Perfect') this.perfect++
        if (this.wicket) this.wickets++
        this.history.unshift({
          name: this.delivery.name,
          grade: this.grade,
          speed: this.speed,
          aim: this.aim,
          landing: this.landing,
          error,
          wicket: this.wicket
        })
        this.history.length = Math.min(6, this.history.length)
        this.enter('FEEDBACK')
        break
      }
      case 'FEEDBACK':
        if (this.age >= 54) this.enter('READY_FOR_NEXT_DELIVERY')
    }
  }
  reset() {
    Object.assign(this, new Bowling(this.bowler, this.seed))
    this.start()
  }
  exit() {
    Object.assign(this, new Bowling(this.bowler, this.seed))
  }
}
