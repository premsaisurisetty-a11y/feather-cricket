import { advance, dt, radius, flightVelocity, type Ball, type Point } from './ball'
import { timing } from './timing'

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export type Target = Pick<Point, 'x' | 'z'>
export function target(x: number, z: number): Target {
  if (!Number.isFinite(x + z)) throw RangeError('Invalid target')
  return { x: clamp(x, -1.25, 1.25), z: clamp(z, -9.5, -1) }
}

// Invert the targeting camera's perspective on the pitch plane. +X is screen left.
export const overhead = { height: 16, centre: -3.3, offset: 3, fov: 0.86 }
export function pitchPoint(u: number, v: number, aspect: number) {
  const { height: h, centre, offset: d, fov } = overhead
  const slope = Math.tan(fov / 2),
    up = (1 - 2 * v) * slope
  const distance = (h * Math.hypot(d, h)) / (h - up * d)
  return target((1 - 2 * u) * aspect * slope * distance, centre - (up * (h * h + d * d)) / (h - up * d))
}

function preset(
  name: string,
  style: 'seam' | 'finger' | 'wrist',
  pace: number,
  z: number,
  swing = 0,
  spin = 0,
  bounce = 1,
  x = 0
) {
  const valid = target(x, z)
  if (
    !name ||
    valid.x !== x ||
    valid.z !== z ||
    ![pace, swing, spin, bounce].every(Number.isFinite) ||
    pace < 18 ||
    pace > 43 ||
    Math.abs(swing) > 6 ||
    Math.abs(spin) > 6 ||
    bounce < 0.5 ||
    bounce > 1.5
  )
    throw RangeError('Invalid preset')
  return { name, style, pace, line: x, length: z, swing, spin, bounce } as const
}
// Pace in m/s at full effort. Length and line are metres relative to pitch centre.
export const deliveries = [
  preset('Fast bowling', 'seam', 41, -5.8),
  preset('Medium pace', 'seam', 32, -5.6),
  preset('In-swing', 'seam', 36, -6.8, 3.8, 0, 1, -0.13),
  preset('Out-swing', 'seam', 35, -6.8, -4, 0, 1, 0.13),
  preset('Off-spin', 'finger', 24, -5.5, 0, 3.5, 1.06),
  preset('Leg-spin', 'wrist', 23, -5.3, 0, -4, 1.1),
  preset('Yorker', 'seam', 39, -9.25, 0, 0, 0.8),
  preset('Bouncer', 'seam', 40, -1.8, 0, 0, 1.37),
  preset('Slower ball', 'seam', 27, -6.4, 0.45, 0, 0.86),
  preset('Full-length delivery', 'seam', 36, -7.9, 0, 0, 0.96),
  preset('Good-length delivery', 'seam', 35, -5.2),
  preset('Short-length delivery', 'seam', 34, -3.1, 0, 0, 1.13)
] as const
export type Delivery = (typeof deliveries)[number]
export const standard = {
  pace: 1,
  accuracy: 0.9,
  swing: 1,
  spin: 1,
  stamina: 100,
  composure: 0.9,
  recovery: 3,
  release: { x: 0.42, y: 2.14, z: 9 }
}
export type Bowler = typeof standard
export function validate(b: Bowler) {
  const { x, y, z } = b.release
  if (
    ![x, y, z, b.stamina, b.recovery, b.pace, b.swing, b.spin, b.accuracy, b.composure].every(
      Number.isFinite
    ) ||
    Math.abs(x) > 1.2 ||
    y < 1.6 ||
    y > 2.6 ||
    z < 8 ||
    z > 9.8 ||
    b.stamina < 20 ||
    b.recovery < 0 ||
    b.pace < 0.85 ||
    b.pace > 1.1 ||
    [b.swing, b.spin].some((v) => v < 0 || v > 2) ||
    [b.accuracy, b.composure].some((v) => v < 0 || v > 1)
  )
    throw RangeError('Invalid bowling attributes')
}
export function cost(power: number) {
  return 4 + 14 * power ** 3
}
export const speed = (ball: Ball) => 3.6 * Math.hypot(ball.vx, ball.vy, ball.vz)
export function handX(d: Delivery, b: Bowler) {
  return b.release.x + (d.style === 'wrist' ? 0.12 : d.style === 'finger' ? -0.12 : 0)
}
export interface ReleasePower {
  pace?: number
  spin?: number
  precision?: number
  extraCost?: number
}
export function generate(
  d: Delivery,
  aim: Target,
  power: number,
  delta: number,
  energy: number,
  seed: number,
  b = standard,
  boost?: ReleasePower
) {
  validate(b)
  if (![power, delta, energy, seed, aim.x, aim.z].every(Number.isFinite) || power < 0 || power > 1)
    throw RangeError('Invalid delivery')
  const fatigue = 1 - clamp(energy / b.stamina, 0, 1)
  const error = clamp(delta / 36, -1, 1)
  const quality = 1 - Math.abs(error) * (0.55 - 0.2 * b.composure)
  const paceMultiplier = boost?.pace ? Math.min(1.15, b.pace * boost.pace) : b.pace
  const pace =
    d.pace * paceMultiplier * (0.76 + 0.24 * power) * (1 - 0.14 * fatigue) * (0.5 + 0.5 * quality)
  const variation =
    (1 - b.accuracy) * 0.25 +
    (boost?.pace ? 0.025 : 0) +
    Math.max(0, power - 0.75) * 0.72 +
    fatigue * 0.26 +
    Math.abs(error) * 0.25
  seed = Math.imul(seed, 0x9e3779b1)
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  const x = aim.x + error * (0.65 - 0.28 * b.composure) + variation * (boost?.precision ?? 1) * noise()
  const z = clamp(aim.z + error * 1.3 + variation * (boost?.precision ?? 1) * noise() * 2, -9.8, 0.4)
  const spin = d.spin * (boost?.spin ? Math.min(1.55, b.spin * boost.spin) : b.spin) * quality,
    swing = d.swing * b.swing * quality
  // Resolve the linear response of the shared integrator to one unit of
  // launch velocity, including the fractional step at the requested length.
  let remaining = b.release.z - z,
    span = 0,
    vertical = 0,
    lateral = 0
  const probe = { vx: 0, vy: 0, vz: 1, spin, swing }
  for (let i = 0; remaining > 0 && i < 360; i++) {
    flightVelocity(probe)
    const fraction = Math.min(dt, remaining / (pace * probe.vz))
    span += probe.vz * fraction
    vertical += probe.vy * fraction
    lateral += probe.vx * fraction
    remaining -= pace * probe.vz * dt
  }
  if (remaining > 0 || !span) throw RangeError('Unreachable length')
  const origin = handX(d, b)
  const ball: Ball = {
    ...b.release,
    x: origin,
    vz: -pace,
    vx: (x - origin - lateral) / span,
    vy: (radius - b.release.y - vertical) / span,
    spin,
    swing,
    bounce: d.bounce,
    grounded: false
  }
  return { ball, speed: speed(ball), grade: timing(delta) }
}
export function prediction(ball: Ball) {
  const copy = { ...ball },
    points: Point[] = []
  for (let tick = 0; tick < 240 && !copy.grounded; tick++) {
    if (tick % 6 === 0) points.push({ ...copy })
    advance(copy, 57)
  }
  return points
}
