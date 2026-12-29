import { expect, it } from 'vitest'
import { advance, release, scripts } from '../../src/core/ball'
import { Running, crease, wicket } from '../../src/core/quick/running'
import {
  distance,
  Field,
  formations,
  launchThrow,
  layout,
  predict,
  throwEnd,
  type Formation
} from '../../src/core/quick/field'
import { Random, skill } from '../../src/core/quick/ai'
import { QuickMatch } from '../../src/core/quick/game'
import { adjudicate } from '../../src/core/rules/adjudication'
import type { Event } from '../../src/core/rules/facts'

const pair = () => new Running('H-01', 'H-02')
const ids = Array.from({ length: 11 }, (_, i) => String(i))
const field = (assisted = true) =>
  new Field(ids, layout('Balanced', 2), skill('Hard'), new Random(51), assisted)
const ball = (x: number, z: number, y = 0.05) => ({ ...release(scripts[0]), x, z, y, vy: 0, vz: 0 })
function decide(events: Event[]) {
  const g = new QuickMatch()
  g.toss('bat')
  return adjudicate(
    {
      ...g.context,
      release: { tick: 0, frontFoot: false, wide: false, noBall: false, outside: 2 },
      events: [...events, { kind: 'dead', tick: 9999 }]
    },
    g.context,
    g.card.rules,
    0
  )
}
it.each([1, 2, 3, 4])('makes %i complete runs with turns and stamina loss', (n) => {
  const r = pair()
  for (let i = 0; i < n; i++) r.call()
  const events: Event[] = []
  for (let i = 1; i <= 1600; i++) {
    if (!r.active && r.calls && !r.turning) events.push({ kind: 'attempt', tick: i })
    if (r.step() === 'run') events.push({ kind: 'run', tick: i })
  }
  expect(r.completed).toBe(n)
  expect(r.pair[0].energy).toBeLessThan(100)
  expect(r.pair[0].home).toBe(n % 2 ? 1 : -1)
  expect(decide(events)).toMatchObject({ runs: n, endsSwapped: !!(n % 2) })
})
it('returns on cancellation and clears queued runs after crossing', () => {
  const r = pair()
  r.call()
  r.call()
  for (let i = 0; i < 160; i++) r.step()
  expect(r.crossed).toBe(true)
  r.cancel()
  for (let i = 0; i < 220; i++) r.step()
  expect([r.calls, r.completed, r.safe('striker'), r.safe('nonStriker')]).toEqual([0, 0, true, true])
})
it('samples a dive at the break and keeps both bats grounded through recovery', () => {
  const r = pair()
  r.call()
  for (let i = 0; i < 270; i++) r.step()
  expect(r.safe('striker')).toBe(false)
  r.dive()
  for (let i = 0; i < 20 && r.active; i++) r.step()
  expect(r.completed).toBe(1)
  for (let i = 0; i < 20; i++) {
    expect(r.safe('striker') && r.safe('nonStriker')).toBe(true)
    r.step()
  }
})
it('identifies the endangered runner before and after crossing and on the line', () => {
  const r = pair()
  r.call()
  const resolve = () =>
    decide([{ kind: 'attempt', tick: 1 }, ...r.evidence('striker', 300, 'fielder')]).wicket
  for (let i = 0; i < 100; i++) r.step()
  expect(resolve()).toMatchObject({ kind: 'runOut', player: 'H-01' })
  for (let i = 0; i < 70; i++) r.step()
  expect(resolve()).toMatchObject({ kind: 'runOut', player: 'H-02' })
  r.pair[1].z = -crease + 0.35
  expect(resolve()).toBeNull()
})
it.each(Object.keys(formations) as Formation[])('%s respects the early ring', (name) => {
  const f = new Field(ids, layout(name, 2), skill('Normal'), new Random(42), true)
  expect(f.outside).toBeLessThanOrEqual(2)
  expect(f.players).toHaveLength(11)
})
it('intercepts with backup, predicts bounce and avoids stacking', () => {
  const f = field(),
    b = ball(4, 3, 3)
  b.vx = 5
  const start = structuredClone(b)
  const forecast = predict(b, f.players, 4)
  expect(forecast.landing).toBeDefined()
  expect(forecast.index).not.toBe(forecast.backup)
  expect(b).toEqual(start)
  const [a, c] = [f.players[0]!, f.players[1]!]
  for (let i = 0; i < 600; i++) a.move(c, f.players)
  expect(distance(a, c)).toBeGreaterThanOrEqual(0.78)
  expect(distance(a, c)).toBeLessThan(0.9)
})
it('requires reach and control for a catch and allows a manual drop', () => {
  const events: Event[] = []
  const f = field(),
    r = pair()
  expect(f.step(ball(0, -12.7, 3), r, 1, events, true)).toBe(false)
  expect(f.step(ball(0, -12.7, 1), r, 2, events, true)).toBe(true)
  expect(decide([{ kind: 'bat', tick: 1 }, ...events]).wicket?.kind).toBe('caught')
  const manual = field(false)
  expect(manual.step(ball(0, -12.7, 1), r, 2, [], true)).toBe(false)
  expect(manual.action).toBe('Dropped')
  expect(manual.players[1]!.cooldown).toBeGreaterThan(0)
})
it('stops ground balls and saves inside the rope', () => {
  const f = field()
  f.step(ball(-3.1, -13.4), pair(), 1, [], false)
  expect(f.action).toBe('Stop')
  const save = field()
  Object.assign(save.players[4]!, { x: 56, z: 0 })
  save.step(ball(56.5, 0), pair(), 1, [], false)
  expect(save.action).toBe('Save')
})
it('keeper gathers then removes bails before a batter returns', () => {
  const f = field(),
    r = pair(),
    b = ball(0, -12.7, 1),
    events: Event[] = []
  r.pair[0].z = -7.95
  f.step(b, r, 1, events, false)
  expect(f.action).toBe('Keeper collection')
  for (let i = 2; i <= 60 && !events.length; i++) f.step(b, r, i, events, false)
  expect(distance(b, wicket('striker'))).toBeLessThan(0.12)
  expect(decide(events).wicket?.kind).toBe('stumped')
})
it.each([5, 36])('uses ballistic throws at %i metres to the vulnerable end', (x) => {
  const r = pair(),
    b = ball(x, -10.06, 1)
  r.pair[0].z = -3
  const end = throwEnd(b, r)
  expect(end).toBe('striker')
  const ticks = launchThrow(b, wicket(end), 0)
  let hit = false
  for (let i = 0; i < ticks; i++)
    if (advance(b, 57) === 'Stumps') {
      hit = true
      break
    }
  expect(hit).toBe(true)
})
it('relays a long return through an available infielder', () => {
  const f = field(),
    r = pair(),
    events: Event[] = [],
    b = ball(50, 0)
  Object.assign(f.players[4]!, { x: 50, z: 0 })
  Object.assign(f.players[6]!, { x: 25, z: -5 })
  f.selectedEnd = 'striker'
  for (let i = 1; i < 500; i++) if (f.step(b, r, i, events, false)) break
  expect(events.filter((e) => e.kind === 'throw')).toHaveLength(2)
  expect(events.some((e) => e.kind === 'break')).toBe(true)
})
