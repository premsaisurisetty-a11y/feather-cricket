import type { Boundary, Conditions, Air } from './environment'
import type { Modifier } from './power/abilities'
import { advance, pitches, radius, release, scripts, type Blade, type Ball, type Point } from './ball'

// Degrees from straight and above horizontal, blade speed (m/s), preferred height.
export const strokes = {
  'Straight drive': [0, 8, 24, 0.48],
  'Cover drive': [-38, 6, 25, 0.52],
  'On drive': [25, 7, 24, 0.45],
  'Off drive': [-20, 5, 24, 0.48],
  'Pull shot': [72, 14, 26, 0.85],
  'Hook shot': [105, 32, 24, 0.92],
  'Cut shot': [-83, 6, 23, 0.75],
  'Sweep shot': [82, 4, 22, 0.32],
  'Reverse sweep': [-75, 9, 21, 0.32],
  'Lofted drive': [8, 36, 26, 0.57],
  'Defensive block': [0, -12, 1, 0.48],
  'Late cut': [-114, 5, 17, 0.67],
  'Flick shot': [48, 11, 21, 0.45],
  'Scoop shot': [153, 51, 20, 0.42]
} as const
export type Stroke = keyof typeof strokes
export { timing } from './timing'

export type Plan = { stroke: Stroke; aim: number; hand: 1 | -1; power: number }
const batters = {
  balanced: { strength: 1, control: 1 },
  technical: { strength: 0.92, control: 1.15 }
} as const
const plane = -8.6
export const lead = 18
export class Practice {
  tick = 0
  readonly ball
  readonly target
  readonly line
  swing?: Plan & { delta: number }
  impact = ''
  boost: Extract<Modifier, { kind: 'bat' }> | undefined
  powerApplied = false
  marker = -1
  result = ''
  constructor(
    readonly script: (typeof scripts)[number],
    readonly rope: Boundary = 57,
    readonly pitch: keyof typeof pitches = 'standard',
    readonly batter: keyof typeof batters = 'balanced',
    incoming?: Ball,
    readonly ability = { strength: 1, control: 1, window: 12, block: 1 },
    readonly conditions?: Conditions,
    readonly air?: Air
  ) {
    this.ball = incoming ?? release(script)
    const forecast = { ...this.ball }
    let ticks = 0
    while (forecast.z > plane + radius + 0.025 && ticks < 240) {
      advance(forecast, rope, undefined, pitch, undefined, conditions, air)
      ticks++
    }
    this.target = ticks - lead
    this.line = forecast.x
  }

  play(plan: Plan) {
    if (
      !this.swing &&
      !this.result &&
      Math.abs(plan.aim) <= 60 &&
      (plan.hand === 1 || plan.hand === -1) &&
      Object.hasOwn(strokes, plan.stroke) &&
      plan.power >= 0.5 &&
      plan.power <= 1.2
    )
      this.swing = { ...plan, delta: this.tick - this.target }
  }

  blade(tick = this.tick) {
    const hand = this.swing?.hand ?? 1
    const age = this.swing ? tick - this.target - this.swing.delta - lead : -lead
    const travel = this.swing?.stroke === 'Defensive block' ? 0.007 : 0.011
    const y = strokes[this.swing?.stroke ?? 'Straight drive'][3]
    return { x: this.line * 0.88 + hand * Math.max(-0.42, Math.min(0.42, age * travel)), y, z: plane }
  }

  private strike(offset: number, plan: Plan & { delta: number }) {
    const b = this.ball
    const [angle, lift, velocity, height] = strokes[plan.stroke]
    const { strength, control } = batters[this.batter]
    const edge =
      Math.abs(offset) >
        0.087 *
          control *
          this.ability.control *
          (plan.stroke === 'Defensive block' ? this.ability.block : 1) || Math.abs(b.y - height) > 0.37
    const block = plan.stroke === 'Defensive block'
    const quality = Math.max(0.35, 1 - Math.abs(plan.delta) * 0.044 - Math.abs(b.y - height) * 0.25)
    const accurate = !edge && Math.abs(plan.delta) <= 6
    const impulse = accurate && !block ? (this.boost?.impulse ?? 1) : 1
    const damping = accurate && block ? (this.boost?.defence ?? 1) : 1
    const direction = !edge ? (this.boost?.direction ?? 1) : 1
    this.powerApplied =
      impulse !== 1 ||
      damping !== 1 ||
      direction !== 1 ||
      (!!this.boost?.timing && Math.abs(plan.delta) > this.ability.window)
    const yaw =
      ((plan.hand * angle + plan.aim + offset * (edge ? 620 : 120 * direction)) * Math.PI) / 180
    const elevation = ((edge ? 22 : lift) * Math.PI) / 180
    const normalSpeed = Math.abs(b.vz) * Math.max(0.25, Math.cos(yaw / 2))
    const speed =
      (normalSpeed * (block ? 0.17 : 0.48) +
        velocity * strength * this.ability.strength * plan.power * impulse) *
      quality *
      damping *
      (edge ? 0.48 : 1)
    b.vx = Math.sin(yaw) * Math.cos(elevation) * speed
    b.vz = Math.cos(yaw) * Math.cos(elevation) * speed
    b.vy = Math.sin(elevation) * speed
    b.spin = offset * 6
    b.grounded = false
    this.marker = this.tick
    this.impact = edge ? 'Edge' : block ? 'Block' : lift >= 20 ? 'Lofted' : 'Ground shot'
  }

  step(onBounce?: (position: Point) => void, onBat?: () => void) {
    if (this.result) return
    const plan = this.swing
    const blade: Blade | undefined =
      plan && !this.impact && Math.abs(plan.delta) <= this.ability.window + (this.boost?.timing ?? 0)
        ? {
            from: this.blade(),
            to: this.blade(this.tick + 1),
            strike: (offset) => {
              this.strike(offset, plan)
              onBat?.()
            }
          }
        : undefined
    this.tick++
    const event = advance(this.ball, this.rope, blade, this.pitch, onBounce, this.conditions, this.air)
    if (event || (!this.impact && this.ball.z < -11) || this.tick > 2400)
      this.result = this.impact
        ? (event ?? 'Inside rope')
        : event === 'Stumps'
          ? 'Miss · Stumps'
          : 'Miss'
    return event
  }
}
