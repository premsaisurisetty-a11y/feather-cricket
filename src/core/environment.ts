export interface Ellipse {
  readonly x: number
  readonly z: number
}
export type Boundary = number | Ellipse
type Horizontal = { x: number; z: number }
export function axes(boundary: Boundary): Ellipse {
  return typeof boundary === 'number' ? { x: boundary, z: boundary } : boundary
}
export function inside(point: Horizontal, boundary: Boundary, inset = 0) {
  if (typeof boundary === 'number') return Math.hypot(point.x, point.z) < boundary - inset
  return (point.x / (boundary.x - inset)) ** 2 + (point.z / (boundary.z - inset)) ** 2 < 1
}
export function limitToRope(point: Horizontal, boundary: Boundary, inset: number) {
  if (inside(point, boundary, inset)) return point
  const { x, z } = axes(boundary)
  const scale = Math.hypot(point.x / (x - inset), point.z / (z - inset))
  return { x: point.x / scale, z: point.z / scale }
}

export const surface = {
  gravity: 9.81,
  drag: 0.09,
  bounce: 0.62,
  grip: 0.91,
  rolling: 4.5,
  turn: 0.55
} as const
export const surfaces = {
  Balanced: surface,
  Fast: { ...surface, bounce: 0.66, grip: 0.95, rolling: 4.1, turn: 0.45 },
  Slow: { ...surface, bounce: 0.54, grip: 0.83, rolling: 5.5, turn: 0.58 },
  Dry: { ...surface, bounce: 0.57, grip: 0.87, rolling: 5.1, turn: 0.79 },
  Green: { ...surface, bounce: 0.64, grip: 0.89, rolling: 5.2, turn: 0.48 },
  'High bounce': { ...surface, bounce: 0.72, grip: 0.91, turn: 0.51 },
  'Low bounce': { ...surface, bounce: 0.49, grip: 0.87, turn: 0.64 }
} as const
export type PitchProfile = keyof typeof surfaces
export const weatherTypes = ['Clear', 'Cloudy', 'Overcast', 'Light rain', 'Windy', 'Hazy'] as const
export type Weather = (typeof weatherTypes)[number]
export const qualities = ['Standard', 'Low', 'High'] as const
export type Quality = (typeof qualities)[number]
export interface Conditions {
  readonly pitch: PitchProfile
  readonly rolling: number
  readonly grip: number
  readonly altitude: number
  readonly weather: Weather
  readonly seed: number
  readonly wind: { readonly direction: number; readonly speed: number; readonly gust: number }
}
export const calm: Conditions = {
  pitch: 'Balanced',
  rolling: 4.5,
  grip: 0.91,
  altitude: 0,
  weather: 'Clear',
  seed: 0,
  wind: { direction: 0, speed: 0, gust: 0 }
}
export function validateConditions(c: Conditions) {
  const bounds = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
  if (
    !Object.hasOwn(surfaces, c.pitch) ||
    !weatherTypes.includes(c.weather) ||
    !Number.isSafeInteger(c.seed) ||
    !bounds(c.rolling, 3, 7) ||
    !bounds(c.grip, 0.8, 0.98) ||
    !bounds(c.altitude, 0, 3000) ||
    !bounds(c.wind.direction, 0, 360) ||
    !bounds(c.wind.speed, 0, 12) ||
    !bounds(c.wind.gust, 0, 4)
  ) {
    throw Error('Invalid playing conditions')
  }
}
export interface Air {
  readonly drag: number
  readonly x: number
  readonly z: number
  readonly gust: number
  readonly phase: number
  readonly speed: number
}
export function air(c: Conditions): Air | undefined {
  if (!c.wind.speed && !c.wind.gust && !c.altitude) return
  const angle = (c.wind.direction * Math.PI) / 180
  const drag = surface.drag * (1 - c.altitude * 0.000026)
  return {
    drag,
    x: Math.sin(angle),
    z: Math.cos(angle),
    speed: c.wind.speed,
    gust: c.wind.gust,
    phase: ((Math.imul(c.seed, 2654435761) >>> 0) / 4294967296) * 2 * Math.PI
  }
}
export function gustAt(a: Air, tick: number) {
  return Math.max(
    0,
    a.speed +
      a.gust * (0.7 * Math.sin(tick * 0.031 + a.phase) + 0.3 * Math.sin(tick * 0.081 + a.phase * 2))
  )
}
