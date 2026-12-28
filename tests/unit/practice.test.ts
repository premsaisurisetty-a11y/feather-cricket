import { expect, it } from 'vitest'
import { Practice, strokes, timing, type Stroke } from '../../src/core/practice'
import { advance, scripts, sweep, release, radius } from '../../src/core/ball'
import { Clock } from '../../src/core/clock'

function run(stroke: Stroke, delta = 0, hz = 60, hand: 1 | -1 = 1, index = 0, power = 1, aim = 0) {
  const p = new Practice(scripts[index]!)
  const clock = new Clock()
  for (let frame = 0; !p.result && frame < 30 * hz; frame++)
    clock.frame((frame * 1000) / hz, () => {
      if (p.tick === p.target + delta) p.play({ stroke, aim, hand, power })
      p.step()
    })
  return p
}
const names = Object.keys(strokes) as Stroke[]
it.each(names)('%s makes repeatable contact across frame schedules and hands', (name) => {
  const p = run(name)
  expect(p.impact).toBeTruthy()
  expect(run(name, 0, 30)).toEqual(p)
  expect(run(name, 0, 144)).toEqual(p)
  expect(run(name, 0, 60, -1).ball.x).toBeCloseTo(-p.ball.x)
})
it('grades both endpoints of each window', () => {
  expect([-13, -12, -7, -6, -3, -2, 2, 3, 6, 7, 12, 13].map(timing)).toEqual([
    'Too Early',
    'Early',
    'Early',
    'Good',
    'Good',
    'Perfect',
    'Perfect',
    'Good',
    'Good',
    'Late',
    'Late',
    'Too Late'
  ])
})
it('separates grades, contact and boundaries', () => {
  expect(names).toHaveLength(14)
  expect(run('Straight drive')).toMatchObject({ impact: 'Ground shot', result: 'Four' })
  expect(run('Lofted drive')).toMatchObject({
    impact: 'Lofted',
    result: 'Six',
    ball: { grounded: false }
  })
  expect(run('Defensive block')).toMatchObject({ impact: 'Block', result: 'Stopped' })
  expect(run('Straight drive', 9).impact).toBe('Edge')
  for (const delta of [-13, 13]) expect(run('Straight drive', delta).result).toMatch(/^Miss/)
  expect(run('Straight drive', 0, 60, 1, 0, 0.5).result).toBe('Stopped')
  expect(run('Straight drive', 0, 60, 1, 0, 1, 35).ball.x).toBeGreaterThan(10)
})
it.each(scripts)('bounces and turns $name', (script) => {
  const b = release(script)
  for (let i = 0; i < 140 && !b.grounded; i++) advance(b, 57)
  expect(b.vy).toBeGreaterThan(0)
  expect(Math.sign(b.vx)).toBe(script.spin || 0)
  expect(Math.abs(b.vz)).toBeLessThan(script.pace * 0.91)
  expect(run('Straight drive', 0, 60, 1, scripts.indexOf(script)).impact).toBe('Ground shot')
})
it('sweeps fast motion and grazing against a moving bat before the wicket', () => {
  const b = { ...release(scripts[0]), z: -8, y: 0.4, vz: -500, vy: 0 }
  const centre = { x: 0, y: 0.4, z: -8.6 }
  expect(
    sweep({ ...b, x: 0.1 + radius }, { ...b, x: 0.1 + radius, z: -11 }, centre, centre, {
      x: 0.1,
      y: 0.4,
      z: 0.01
    })
  ).toBeLessThan(1)
  expect(advance({ ...b }, 57)).toBe('Stumps')
  let hits = 0
  expect(
    advance(b, 57, {
      from: { ...centre, x: -0.15 },
      to: { ...centre, x: 0.85 },
      strike: () => {
        hits++
        b.vz = 25
      }
    })
  ).toBeUndefined()
  expect(hits).toBe(1)
  expect(b.z).toBeGreaterThan(-8.54)
})
it('orders bounce and rope within one tick and counts exact ground ties as four', () => {
  const b = { ...release(scripts[0]), z: 0, x: 56.9, vx: 24, vy: -2, vz: 0 }
  const fall = (-(b.vy * (1 - 0.09 / 120) - 9.81 / 120) * 0.1) / (24 * (1 - 0.09 / 120))
  for (const [offset, expected] of [
    [-0.002, 'Four'],
    [0, 'Four'],
    [0.002, 'Six']
  ] as const)
    expect(advance({ ...b, y: radius + fall + offset }, 57)).toBe(expected)
})
it('uses the selected surface in prediction and resolves player attributes at impact', () => {
  const standard = new Practice(scripts[0])
  const soft = new Practice(scripts[0], 57, 'soft')
  const technical = new Practice(scripts[0], 57, 'standard', 'technical')
  for (const p of [standard, soft, technical]) {
    while (p.tick < p.target) p.step()
    p.play({ stroke: 'Straight drive', hand: 1, aim: 0, power: 1 })
    for (let i = 0; i < 24; i++) p.step()
    expect(p.impact).toBe('Ground shot')
  }
  expect(soft.target).toBeGreaterThan(standard.target)
  expect(technical.ball.vz).toBeLessThan(standard.ball.vz)
})
