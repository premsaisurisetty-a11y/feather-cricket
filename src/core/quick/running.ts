import { players } from '../teams/clubs'
import { effect, type Ratings } from '../teams/players'
import { dt } from '../ball'
import type { End, Event } from '../rules/facts'

export const crease = 8.84
export function wicket(end: End) {
  return { x: 0, z: end === 'striker' ? -10.06 : 10.06 }
}
export const ends: End[] = ['striker', 'nonStriker']
export class Runner {
  readonly fatigue: number
  boost = 0
  boostFatigue = 1
  z: number
  direction = 0
  dive = 0
  constructor(
    readonly id: string,
    public home: number,
    readonly speed: number,
    public energy = 100,
    r = players.get(id)?.ratings
  ) {
    this.speed *= 1 + 0.065 * effect(r?.running)
    this.fatigue = 0.34 * (1 - 0.12 * effect(r?.stamina))
    this.z = home * 9.1
  }
  get reach() {
    return this.dive > 0 ? 1.15 : 0.35
  }
  grounded(sign: number) {
    return sign * this.z + this.reach >= crease
  }
  get pace() {
    return this.speed * (0.78 + 0.0022 * this.energy) * (1 + this.boost)
  }
  move(sign: number) {
    this.direction = sign
    const step = Math.min(Math.abs(sign * 9.1 - this.z), this.pace * dt * (this.dive ? 1.23 : 1))
    this.z += sign * step
    this.energy = Math.max(0, this.energy - step * this.fatigue * this.boostFatigue)
    if (this.dive) this.dive--
  }
}
export class Running {
  pair: [Runner, Runner]
  active = false
  back = false
  calls = 0
  completed = 0
  turning = 0
  constructor(a: string, b: string, energy = new Map<string, number>(), ratings?: (id: string) => Ratings | undefined) {
    this.pair = [new Runner(a, -1, 7.95, energy.get(a), ratings?.(a)), new Runner(b, 1, 7.45, energy.get(b), ratings?.(b))]
  }
  call() {
    if (this.back) return
    this.calls = Math.min(4, this.calls + 1)
  }
  cancel() {
    this.calls = 0
    if (this.active) this.back = true
  }
  dive() {
    for (const r of this.pair)
      if (!r.dive && r.energy >= 4 && this.active) {
        r.dive = 32
        r.energy -= 4
      }
  }
  get crossed() {
    const [a, b] = this.pair
    return this.active && (a.z - b.z) * a.home < 0
  }
  get duration() {
    return Math.max(...this.pair.map((r) => (2 * crease) / r.pace)) + 0.12
  }
  eta(end: End) {
    const sign = Math.sign(wicket(end).z)
    const runner = this.pair.find((r) => r.home * (this.active && !this.back ? -1 : 1) === sign)!
    return Math.max(0, crease - runner.z * sign - runner.reach) / runner.pace
  }
  safe(end: End) {
    const sign = Math.sign(wicket(end).z)
    return this.pair.some((r) => r.grounded(sign))
  }
  step() {
    if (this.turning) {
      for (const r of this.pair) {
        if (r.dive) {
          r.move(r.home)
          r.dive = Math.abs(r.z) + 0.35 < crease ? 1 : 0
        }
        if (!r.dive) r.direction = 0
      }
      this.turning--
      return
    }
    if (!this.active && !this.calls) return
    if (!this.active) {
      this.active = true
      this.calls--
    }
    for (const r of this.pair) {
      const sign = this.back ? r.home : -r.home
      if (!r.grounded(sign)) r.move(sign)
      else r.direction = 0
    }
    if (!this.pair.every((r) => r.grounded(this.back ? r.home : -r.home))) return
    for (const r of this.pair) {
      if (!this.back) r.home *= -1
      r.direction = 0
      if (r.dive) r.dive = 1
    }
    this.turning = 18
    this.active = false
    const success = !this.back
    this.back = false
    if (success) this.completed++
    return success ? 'run' : 'returned'
  }
  // Grounding is sampled after movement and before the physical break at this tick.
  evidence(end: End, tick: number, by: 'keeper' | 'fielder', fielder?: string): Event[] {
    return [
      { kind: 'grounded', tick, end, safe: this.safe(end) },
      { kind: 'break', tick, end, by, ...(fielder ? { fielder } : {}), fair: true, phase: 'later', crossed: this.crossed }
    ]
  }
}
