import { test, expect } from 'vitest'
import { advance, crossing, type Ball } from '../../src/core/ball'
import {
  air,
  axes,
  calm,
  gustAt,
  inside,
  surfaces,
  validateConditions
} from '../../src/core/environment'
import { cameraNames, flagship, getVenue, validateVenues, venues } from '../../src/core/venues'
import { Field, Fielder, layout } from '../../src/core/quick/field'
import { skill, Random } from '../../src/core/quick/ai'
import { Running } from '../../src/core/quick/running'

const ball = (patch: Partial<Ball> = {}): Ball => ({
  x: 0,
  y: 0.048,
  z: 0,
  vx: 0,
  vy: -4,
  vz: 3,
  spin: 3,
  grounded: false,
  ...patch
})

test('eight valid venues include home sides, distinct architecture and six bounded anchors', () => {
  expect(() => validateVenues()).not.toThrow()
  expect(new Set(venues.map((v) => v.architecture)).size).toBe(8)
  expect(venues.flatMap((v) => v.home)).toHaveLength(12)
  expect(() => getVenue('missing')).toThrow()
  for (const venue of venues) {
    expect(venue.description).toBeTruthy()
    const size = axes(venue.boundary)
    for (const name of cameraNames) {
      const anchor = venue.cameras[name]
      const projection = Math.cos(anchor.elevation) * anchor.radius
      expect(projection).toBeLessThan(Math.max(size.x, size.z))
    }
  }
  for (const value of [
    { ...calm, altitude: 4200 },
    { ...calm, wind: { direction: -1, speed: 2, gust: 3 } },
    { ...calm, rolling: 9 }
  ])
    expect(() => validateConditions(value)).toThrow()
  for (const pitch of Object.keys(surfaces) as (keyof typeof surfaces)[])
    expect(() => validateConditions({ ...calm, pitch })).not.toThrow()
})

test('swept ellipse matches the rope axes for an aerial six and a ground-first four', () => {
  const rope = { x: 60, z: 52 }
  const from = { x: 59, y: 2, z: 0 }
  expect(crossing(from, { x: 61, y: 2, z: 0 }, rope)).toBeCloseTo(0.5)
  expect(crossing({ x: 0, y: 0, z: 51 }, { x: 0, y: 0, z: 53 }, rope)).toBeCloseTo(0.5)
  const shot = ball({ ...from, vx: 200, vy: 0, vz: 0 })
  expect(advance(shot, rope)).toBe('Six')
  expect(shot.x).toBeCloseTo(60, 9)
  const low = ball({ x: 59, y: 0.038, vx: 200, vy: -1, vz: 0 })
  expect(advance(low, rope)).toBe('Four')
  expect(low.x).toBeCloseTo(60, 9)
})

test('pitch profiles change bounce, pace retention and spin, with independent outfield resistance', () => {
  const low = ball(),
    high = ball(),
    dry = ball(),
    fast = ball()
  advance(low, 57, undefined, 'standard', undefined, { ...calm, pitch: 'Low bounce' })
  advance(high, 57, undefined, 'standard', undefined, { ...calm, pitch: 'High bounce' })
  advance(dry, 57, undefined, 'standard', undefined, { ...calm, pitch: 'Dry' })
  advance(fast, 57, undefined, 'standard', undefined, { ...calm, pitch: 'Fast' })
  expect(high.vy).toBeGreaterThan(low.vy)
  expect(dry.vx).toBeGreaterThan(fast.vx)
  expect(fast.vz).toBeGreaterThan(dry.vz)
  const slow = ball({ x: 10, y: 0.036, vx: 4, vy: 0, vz: 0, grounded: true })
  const quick = { ...slow }
  advance(slow, 57, undefined, 'standard', undefined, { ...calm, rolling: 6 })
  advance(quick, 57, undefined, 'standard', undefined, { ...calm, rolling: 3 })
  expect(slow.vx).toBeLessThan(quick.vx)
})

test('weather visuals preserve neutral physics and wind uses direction, magnitude and seed', () => {
  function flight(direction: number, speed: number, seed: number, gust = 2) {
    const conditions = { ...calm, seed, wind: { direction, speed, gust } }
    const b = ball({ y: 4, vx: 0, vz: -16, vy: 1, spin: 0 })
    const wind = air(conditions)
    for (let n = 0; n < 50; n++) advance(b, 57, undefined, 'standard', undefined, conditions, wind)
    return b
  }
  expect(flight(90, 9, 4)).toEqual(flight(90, 9, 4))
  expect(flight(90, 9, 4).x).toBeGreaterThan(flight(90, 3, 4).x)
  expect(flight(90, 9, 4).x).not.toEqual(flight(90, 9, 21).x)
  expect(flight(0, 9, 4).z).toBeGreaterThan(flight(180, 9, 4).z)
  expect(
    gustAt(air({ ...calm, wind: { direction: 90, speed: 0, gust: 3 } })!, 2)
  ).toBeGreaterThanOrEqual(0)
  for (const weather of ['Cloudy', 'Overcast', 'Light rain', 'Hazy'] as const)
    expect(air({ ...calm, weather })).toBeUndefined()
})

test('formation and movement keep fielders inside the ellipse, including catches and saves near the rope', () => {
  const boundary = { x: 48, z: 63 }
  const points = layout('Boundary protection', 5, boundary)
  expect(points.every((p) => inside(p, boundary, 1))).toBe(true)
  const fielder = new Fielder('test', 47.61, 0, 8, boundary)
  fielder.move({ x: 49, z: 0 }, [fielder], true)
  expect(fielder.x).toBe(47.61)
  const field = new Field(
    points.map((_, i) => String(i)),
    points,
    skill('Normal'),
    new Random(4),
    true,
    boundary
  )
  const p = field.players[1]!
  p.x = 48.2
  p.z = 0
  const runners = new Running('a', 'b')
  const events: Parameters<Field['step']>[3] = []
  expect(field.step(ball({ x: 47.8, z: 0, y: 1 }), runners, 10, events, true)).toBe(false)
  p.x = 47
  expect(field.step(ball({ x: 47.1, z: 0, y: 1, vx: 0, vz: 0 }), runners, 20, events, true)).toBe(true)
  expect(events.at(-1)?.kind).toBe('catch')
  p.x = 47
  field.step(ball({ x: 47.1, z: 0, y: 0.036, grounded: true }), runners, 30, events, false)
  expect(field.action).toBe('Save')
  expect(flagship.boundary).toBe(57)
})
