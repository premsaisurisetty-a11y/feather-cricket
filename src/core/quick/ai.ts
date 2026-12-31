import { advance, type Ball } from '../ball'
import { clamp, deliveries, target, type Target } from '../delivery'
import { lead, strokes, type Stroke } from '../practice'
import type { Running } from './running'
export const levels = ['Beginner', 'Easy', 'Normal', 'Hard', 'Expert', 'Legendary'] as const
export type Level = (typeof levels)[number]
export function skill(level: Level) {
  const i = levels.indexOf(level)
  return {
    delay: 27 - 4 * i,
    timing: 22 - i * 3.6,
    precision: 0.32 + i * 0.124,
    tactics: 0.25 + 0.145 * i,
    fieldDelay: 40 - 6 * i,
    risk: 0.35 + 0.09 * i
  }
}
export type Skill = ReturnType<typeof skill>
export class Random {
  constructor(private state: number) {}
  next() {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0
    return this.state / 4294967296
  }
  signed() {
    return 2 * this.next() - 1
  }
}
export type Situation = {
  rate: number
  remaining: number
  wickets: number
  over: number
  recent: number
  order: number
  freeHit: boolean
}
export function intent(s: Situation) {
  const last = s.remaining <= 6
  return clamp(
    0.34 +
      s.rate * 0.035 +
      (last ? 0.22 : 0) +
      (s.freeHit ? 0.4 : 0) +
      Math.min(0.08, s.over * 0.008) -
      (s.wickets <= 2 && !last ? 0.33 : 0) -
      s.order * 0.012,
    0,
    1
  )
}
export function formationAI(s: Situation, ability: Skill, random: Random) {
  if (random.next() > ability.tactics) return 'Balanced'
  if (s.remaining <= 6) return 'Final-over defense'
  if (s.recent > 9 || s.rate > 10) return 'Boundary protection'
  if (s.wickets < 4) return 'Aggressive'
  return s.over % 2 ? 'Spin attack' : 'Pace attack'
}
export function bowlAI(
  s: Situation,
  ability: Skill,
  random: Random,
  previous: number,
  energy: number,
  field: string
) {
  const pressure = intent(s)
  const spin = field === 'Spin attack' || energy < 34
  const weak = (s.order * 7 + s.over) % deliveries.length
  const tactical = random.next() < ability.tactics
  let index =
    tactical && random.next() < 0.64
      ? spin
        ? 4 + Number(random.next() > 0.5)
        : pressure > 0.72 || s.recent > 9
          ? random.next() < 0.6
            ? 6
            : 8
          : weak
      : Math.floor(random.next() * deliveries.length)
  if (index === previous) index = (index + 1 + Math.floor(random.next() * 11)) % 12
  const d = deliveries[index]!
  const scatter = 1 - ability.precision
  const side = s.order % 2 ? -1 : 1
  return {
    index,
    aim: target(
      d.line + side * (tactical ? 0.16 : 0.3) + random.signed() * (0.16 + scatter * 0.58),
      d.length + random.signed() * (0.45 + scatter * 2)
    ),
    power: clamp(0.62 + pressure * 0.28 + random.signed() * 0.14 - (energy < 33 ? 0.22 : 0), 0.32, 1),
    delta: Math.round(random.signed() * (4 + scatter * 35))
  }
}
// Called once after the perception delay. Only observed flight and field positions are available.
export function batAI(observed: Ball, field: Target[], s: Situation, ability: Skill, random: Random) {
  const b = { ...observed }
  let until = 0
  while (b.z > -8.539 && until < 230) {
    advance(b, 57)
    until++
  }
  const attack = intent(s)
  const risk = attack * ability.risk
  const error =
    (1 - ability.precision) * (Math.abs(b.spin) + Math.abs(b.swing ?? 0) + Math.abs(b.vz) * 0.04)
  const height = b.y + random.signed() * error * 0.1
  const line = b.x + random.signed() * (1 - ability.precision) * 0.4
  const fieldDirections = field.map((f) => Math.atan2(f.x, f.z + 8.6))
  let best = -Infinity
  let stroke: Stroke = 'Straight drive'
  for (const name of Object.keys(strokes) as Stroke[]) {
    const [angle, lift, pace, y] = strokes[name]
    const direction = (angle * Math.PI) / 180
    let gap = 1
    for (const angle of fieldDirections)
      gap = Math.min(gap, Math.abs(Math.sin((angle - direction) / 2)) * 7)
    const loft = lift >= 20
    const block = name === 'Defensive block'
    const value =
      gap * ability.tactics +
      0.2 * Math.sign(angle * line) -
      Math.abs(height - y) * 2.7 +
      (block ? (attack < 0.38 ? 1.45 : -0.8) : loft ? risk * 2.6 - 0.9 : pace / 50) +
      random.signed() * (1.1 - ability.tactics)
    if (value > best) {
      best = value
      stroke = name
    }
  }
  const delta = Math.round(random.signed() * (ability.timing + error + s.order * 0.46))
  return {
    wait: Math.max(0, until - lead + delta),
    delta,
    plan: {
      stroke,
      aim: Math.round(random.signed() * (20 - ability.precision * 16)),
      hand: 1 as const,
      power: clamp(0.72 + attack * 0.47 - s.order * 0.015, 0.55, 1.18)
    }
  }
}
export function safeCall(runners: Running, seconds: number, s: Situation, ability: Skill) {
  if (runners.active || runners.turning || runners.calls || runners.completed >= 5) return false
  const margin = 0.45 - ability.risk * 0.45 - intent(s) * 0.23
  return seconds > runners.duration + margin
}
