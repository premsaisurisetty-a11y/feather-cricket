import { surface, surfaces, gustAt, type Boundary, type Conditions, type Air } from './environment'
export { surface } from './environment'
import { Clock } from './clock'

export type Point = { x: number; y: number; z: number }
export type Ball = Point & {
  vx: number
  vy: number
  vz: number
  spin: number
  swing?: number
  bounce?: number
  grounded: boolean
  airTick?: number
}
export const dt = 1 / Clock.frequency
export const radius = 0.036
export const pitches = {
  standard: surface,
  soft: { ...surface, bounce: 0.48, grip: 0.86 }
} as const
export const scripts = [
  { name: 'Medium', pace: 20, drop: 1.1, spin: 0 },
  { name: 'Quick', pace: 27, drop: 2.3, spin: 0 },
  { name: 'Turn away', pace: 17, drop: 0.7, spin: 1 },
  { name: 'Turn in', pace: 18, drop: 1, spin: -1 }
] as const

export function release(script: (typeof scripts)[number]): Ball {
  return {
    x: 0,
    y: 2,
    z: 9,
    vx: 0,
    vy: -script.drop,
    vz: -script.pace,
    spin: script.spin,
    grounded: false
  }
}

// Segment against a translating box in its local frame, expanded by the ball radius.
export function sweep(a: Point, b: Point, start: Point, end: Point, half: Point) {
  let enter = 0,
    exit = 1
  for (const axis of ['x', 'y', 'z'] as const) {
    const from = a[axis] - start[axis],
      delta = b[axis] - end[axis] - from
    const size = half[axis] + radius
    if (!delta) {
      if (Math.abs(from) > size) return Infinity
      continue
    }
    const lo = (-size - from) / delta,
      hi = (size - from) / delta
    enter = Math.max(enter, Math.min(lo, hi))
    exit = Math.min(exit, Math.max(lo, hi))
  }
  return enter <= exit ? enter : Infinity
}

export function crossing(a: Point, b: Point, rope: Boundary) {
  if (typeof rope !== 'number') {
    return crossing(
      { x: a.x / rope.x, y: a.y, z: a.z / rope.z },
      { x: b.x / rope.x, y: b.y, z: b.z / rope.z },
      1
    )
  }
  const x = b.x - a.x,
    z = b.z - a.z
  const c = a.x * a.x + a.z * a.z - rope * rope
  if (c >= 0) return 0
  if (b.x * b.x + b.z * b.z < rope * rope) return Infinity
  const dot = a.x * x + a.z * z,
    length = x * x + z * z
  return (Math.sqrt(dot * dot - length * c) - dot) / length
}

// Shared by forward simulation and the bowling inverse launch solver.
export function flightVelocity(
  ball: Pick<Ball, 'vx' | 'vy' | 'vz' | 'spin' | 'swing' | 'airTick'>,
  air?: Air
) {
  if (air) {
    const tick = ball.airTick ?? 0
    const gust = gustAt(air, tick)
    const damping = 1 - air.drag * dt
    ball.vx = (ball.vx + (ball.spin * 0.18 + (ball.swing ?? 0) + air.drag * air.x * gust) * dt) * damping
    ball.vz = ball.vz * damping + air.drag * air.z * gust * dt
    ball.vy = ball.vy * damping - surface.gravity * dt
    ball.airTick = tick + 1
    return
  }
  const damping = 1 - surface.drag * dt
  ball.vx = (ball.vx + (ball.spin * 0.18 + (ball.swing ?? 0)) * dt) * damping
  ball.vz *= damping
  ball.vy = ball.vy * damping - surface.gravity * dt
}

export type Blade = { from: Point; to: Point; strike: (offset: number) => void }
export function advance(
  ball: Ball,
  rope: Boundary,
  blade?: Blade,
  pitch: keyof typeof pitches = 'standard',
  onBounce?: (point: Point) => void,
  conditions?: Conditions,
  air?: Air
) {
  const onStrip = !conditions || (Math.abs(ball.x) <= 1.525 && Math.abs(ball.z) <= 11.4)
  const p = conditions ? (onStrip ? surfaces[conditions.pitch] : surface) : pitches[pitch]
  const rollingResistance = onStrip ? p.rolling : conditions!.rolling

  const rolling = ball.y <= radius && ball.vy === 0
  if (rolling) {
    const damping = Math.max(0, 1 - (rollingResistance * dt) / (Math.hypot(ball.vx, ball.vz) || 1))
    ball.vx *= damping
    ball.vz *= damping
  } else flightVelocity(ball, air)
  let remaining = dt
  // At most one ground and one bat response before a terminal event.
  for (let i = 0; i < 4 && remaining > 0; i++) {
    const end = {
      x: ball.x + ball.vx * remaining,
      y: ball.y + ball.vy * remaining,
      z: ball.z + ball.vz * remaining
    }
    const floor = end.y <= radius && ball.vy < 0 ? (radius - ball.y) / (ball.vy * remaining) : Infinity
    const boundary = crossing(ball, end, rope)
    let wicket = Infinity
    for (const z of [-10.06, 10.06]) {
      const centre = { x: 0, y: 0.375, z }
      wicket = Math.min(wicket, sweep(ball, end, centre, centre, { x: 0.118, y: 0.375, z: 0.02 }))
    }
    const start = blade && {
      ...blade.to,
      x: blade.to.x + ((blade.from.x - blade.to.x) * remaining) / dt
    }
    const bat =
      blade && start ? sweep(ball, end, start, blade.to, { x: 0.09, y: 0.39, z: 0.025 }) : Infinity
    const t = Math.min(1, floor, boundary, wicket, bat)
    ball.x += ball.vx * remaining * t
    ball.y += ball.vy * remaining * t
    ball.z += ball.vz * remaining * t
    remaining *= 1 - t
    if (floor <= boundary + 1e-9 && floor <= 1 && floor <= Math.min(wicket, bat)) {
      ball.y = radius
      const strip = !conditions || (Math.abs(ball.x) <= 1.525 && Math.abs(ball.z) <= 11.4)
      const bounce = conditions ? (strip ? surfaces[conditions.pitch] : surface) : p
      const grip = strip ? bounce.grip : conditions!.grip
      onBounce?.({ x: ball.x, y: radius, z: ball.z })
      ball.grounded = true
      if (ball.swing) ball.swing = 0
      ball.vy = ball.vy > -0.95 ? 0 : -ball.vy * bounce.bounce * (ball.bounce ?? 1)
      ball.vx = ball.vx * grip + ball.spin * bounce.turn
      ball.spin *= 0.3
      ball.vz *= grip
    }
    if (t === boundary) return ball.grounded ? 'Four' : 'Six'
    if (t === wicket) return 'Stumps'
    if (t === bat && blade && start) {
      blade.strike(ball.x - start.x - (blade.to.x - start.x) * t)
      blade = undefined
    }
  }
  if (rolling && !ball.vx && !ball.vz) return 'Stopped'
}
