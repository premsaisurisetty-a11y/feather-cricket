import { it, expect } from 'vitest'
import { Bowling, centreTick, runTicks } from '../../src/core/bowling'
import {
  deliveries,
  generate,
  target,
  standard,
  pitchPoint,
  overhead,
  cost
} from '../../src/core/delivery'
import { Clock } from '../../src/core/clock'
import { advance, radius } from '../../src/core/ball'
import { Practice } from '../../src/core/practice'
import { scripts } from '../../src/core/ball'

function ticks(p: Bowling, n: number) {
  for (let i = 0; i < n; i++) p.step()
}
function launch(p: Bowling, index: number, power = 75, delta = 0) {
  p.start()
  p.select(index)
  p.confirm()
  p.confirm()
  p.setPower(power)
  p.confirm()
  ticks(p, runTicks + centreTick + delta)
  p.confirm()
}
function trial(index: number, power = 75, delta = 0, seed = 73) {
  const p = new Bowling(standard, seed)
  launch(p, index, power, delta)
  ticks(p, 400)
  return p
}
it.each(deliveries.map((d, index) => ({ d, index })))(
  'tracks $d.name to its first ground contact',
  ({ d, index }) => {
    const p = trial(index)
    expect(p.state).toBe('READY_FOR_NEXT_DELIVERY')
    expect(p.history[0]!.error).toBeLessThan(0.06)
    expect(p.landing!.y).toBe(radius)
    expect(p.speed).toBeGreaterThan(70)
    expect(p.speed).toBeLessThan(160)
    expect(d.pace).toBeGreaterThan(0)
    expect(d.bounce).toBeGreaterThan(0)
    expect(target(d.line, d.length)).toEqual(p.aim)
    expect(trial(index)).toEqual(p)
  }
)
it('compares all seeded profiles', () => {
  for (const seed of [1, 73, 12345]) {
    const profiles = deliveries.map((_, i) => trial(i, 75, 0, seed))
    const signatures = profiles.map((p) =>
      [p.speed, p.landing!.z, p.ball!.x, p.ball!.y].map((n) => n.toFixed(2)).join('/')
    )
    expect(new Set(signatures).size).toBe(12)
    expect(profiles[6]!.landing!.z).toBeLessThan(-9)
    expect(profiles[7]!.ball!.y).toBeGreaterThan(1.2)
    expect(profiles[8]!.speed).toBeLessThan(profiles[1]!.speed)
    expect(profiles[9]!.landing!.z).toBeLessThan(profiles[10]!.landing!.z)
    expect(profiles[10]!.landing!.z).toBeLessThan(profiles[11]!.landing!.z)
  }
})
it('opposes airborne swing and post-pitch turn', () => {
  for (const i of [2, 3, 4, 5]) {
    const d = deliveries[i]!
    const { ball } = generate(d, target(0, -6), 0.75, 0, 100, 42)
    const vx = ball.vx
    for (let j = 0; j < 20; j++) advance(ball, 57)
    const sign = i % 2 ? -1 : 1
    if (i < 4) expect(sign * (ball.vx - vx)).toBeGreaterThan(0.25)
    for (let j = 0; !ball.grounded && j < 200; j++) advance(ball, 57)
    expect(ball.swing).toBe(0)
    if (i >= 4) expect(sign * ball.vx).toBeGreaterThan(0.5)
  }
})
it('inverts screen rays, mirrors horizontal movement and clamps line and length', () => {
  const { height: h, offset: d, centre, fov } = overhead
  for (const aspect of [1, 16 / 9, 2.2]) {
    for (const { x, z } of [target(0.7, -8.25), target(-0.5, -2)]) {
      const slope = Math.tan(fov / 2),
        depth = (h * h + d * d - d * (z - centre)) / Math.hypot(h, d)
      const a = pitchPoint(
        0.5 - x / (2 * aspect * slope * depth),
        0.5 + ((z - centre) * h) / (2 * Math.hypot(h, d) * slope * depth),
        aspect
      )
      expect(a.x).toBeCloseTo(x, 8)
      expect(a.z).toBeCloseTo(z, 8)
    }
  }
  expect(target(8, -20)).toEqual({ x: 1.25, z: -9.5 })
  expect(target(-9, 12)).toEqual({ x: -1.25, z: -1 })
  expect(() => target(NaN, 0)).toThrow()
})
it('resolves all release grades and weakens movement for poor timing', () => {
  expect([-18, -9, -4, 0, 9, 18].map((delta) => trial(0, 75, delta).grade)).toEqual([
    'Too Early',
    'Early',
    'Good',
    'Perfect',
    'Late',
    'Too Late'
  ])
  const ideal = trial(2),
    bad = trial(2, 75, 30)
  expect(bad.speed).toBeLessThan(ideal.speed)
  expect(bad.history[0]!.error).toBeGreaterThan(ideal.history[0]!.error)
  for (const i of [2, 4]) {
    const p = new Bowling(),
      q = new Bowling()
    launch(p, i)
    launch(q, i, 75, -32)
    expect(Math.abs(p.ball!.swing! + p.ball!.spin)).toBeGreaterThan(
      Math.abs(q.ball!.swing! + q.ball!.spin)
    )
  }
  expect(trial(7).wicket).toBe(false)
})
it('trades velocity for precision and fatigue, recovers on next and resets', () => {
  const p = trial(0, 100)
  expect(p.speed).toBeGreaterThan(trial(0, 30).speed)
  expect(p.history[0]!.error).toBeGreaterThan(trial(0).history[0]!.error)
  const speed = p.speed
  expect(p.energy).toBe(100 - cost(1))
  p.confirm()
  expect(p.energy).toBe(100 - cost(1) + standard.recovery)
  for (let i = 0; i < 10; i++) {
    launch(p, 0, 100)
    ticks(p, 400)
    if (i < 9) p.confirm()
  }
  expect(p.speed).toBeLessThan(speed)
  expect(p.history).toHaveLength(6)
  expect(p.count).toBe(11)
  p.reset()
  expect(p.energy).toBe(100)
  expect(p.count).toBe(0)
  expect(p.history).toHaveLength(0)
  expect(() => new Bowling({ ...standard, accuracy: 2 })).toThrow()
})
it('guards order, pause, expiry, exit and duplicate commands', () => {
  const p = new Bowling()
  p.confirm()
  p.setPower(1)
  expect(p.state).toBe('IDLE')
  p.start()
  p.select(12)
  p.move(0.4, -5)
  p.confirm()
  p.move(1, -1)
  p.select(2)
  expect(p.aim).toEqual({ x: 0.4, z: -5 })
  expect(p.index).toBe(0)
  p.confirm()
  p.confirm()
  p.paused = true
  ticks(p, 300)
  p.confirm()
  expect(p.age).toBe(0)
  p.paused = false
  ticks(p, runTicks + centreTick * 2)
  expect(p.grade).toBe('Too Late')
  const energy = p.energy
  p.confirm()
  p.confirm()
  ticks(p, 600)
  expect(p.count).toBe(1)
  expect(p.energy).toBe(energy)
  p.exit()
  ticks(p, 100)
  expect(p.state).toBe('IDLE')
})
it('replays identical tick commands across frame schedules', () => {
  const replay = (hz: number) => {
    const p = new Bowling(),
      clock = new Clock()
    p.start()
    p.confirm()
    p.confirm()
    p.confirm()
    for (let i = 0; i <= 4 * hz; i++)
      clock.frame((i * 1000) / hz, (tick) => {
        if (tick === runTicks + centreTick + 1) p.confirm()
        p.step()
      })
    return p
  }
  expect(replay(30)).toEqual(replay(144))
  expect(replay(60).perfect).toBe(1)
})
it('sweeps stumps, counts a contact once and preserves scripted batting', () => {
  const p = new Bowling()
  launch(p, 6)
  Object.assign(p.ball!, { x: 0, y: 0.35, z: -9, vz: -400 })
  ticks(p, 400)
  expect(p.wickets).toBe(1)
  const bat = new Practice(scripts[0])
  for (let i = 0; i < 1200; i++) {
    if (bat.tick === bat.target) bat.play({ stroke: 'Lofted drive', hand: 1, aim: 0, power: 1 })
    bat.step()
  }
  expect(bat.result).toBe('Six')
})
it('preserves variation when retargeting and rejects invalid effort', () => {
  const common = deliveries.map((d) => {
    const { ball } = generate(d, target(0, -5), 0.75, 0, 100, 17)
    for (let i = 0; i < 32; i++) advance(ball, 57)
    return [ball.x, ball.y, ball.z].map((x) => x.toFixed(4)).join('/')
  })
  expect(new Set(common).size).toBe(12)
  expect(() => generate(deliveries[0], target(0, -5), 1.2, 0, 100, 1)).toThrow()
})
it('keeps the guide on the live perfect trajectory and resets mid-flight', () => {
  const p = new Bowling()
  p.start()
  const points = p.preview()
  launch(p, 0)
  p.step()
  for (const point of points) {
    expect(p.ball!.x).toBeCloseTo(point.x)
    expect(p.ball!.y).toBeCloseTo(point.y)
    ticks(p, 6)
  }
  p.reset()
  ticks(p, 300)
  expect(p.count).toBe(0)
  expect(p.ball).toBeUndefined()
})
