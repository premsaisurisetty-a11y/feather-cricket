import { EvidenceRecorder } from '../../src/core/rules/adapter'
import { advance, release as releaseBall, scripts } from '../../src/core/ball'
import { it, expect } from 'vitest'
import { adjudicate, sumExtras } from '../../src/core/rules/adjudication'
import { preset, notation } from '../../src/core/rules/competition'
import { fromPhysics, type Event, type Context, type DeliveryFacts } from '../../src/core/rules/facts'

const rules = preset('Feather T20')
const c: Context = {
  matchId: 'm',
  inningsId: 'i',
  deliveryId: 'd',
  sequence: 1,
  striker: 's',
  nonStriker: 'n',
  bowler: 'b',
  freeHit: false
}
const release = { wide: false, frontFoot: false, noBall: false, tick: 0, outside: 2 }
const bat: Event = { kind: 'bat', tick: 2 }
const body: Event = { kind: 'body', tick: 2, shot: true, avoiding: false, part: 'pad' }
const projection: Event = { kind: 'lbw', tick: 3, pitch: 'inline', impact: 'inline', hits: true }
const ground: Event = { kind: 'ground', tick: 3 }
const rope: Event = { kind: 'boundary', tick: 20 }
const dead: Event = { kind: 'dead', tick: 24 }
const safe: Event = { kind: 'grounded', end: 'striker', safe: false, tick: 4 }
const broken: Event = {
  kind: 'break',
  by: 'ball',
  end: 'striker',
  phase: 'stroke',
  fair: true,
  crossed: false,
  tick: 6
}
const caught: Event = { kind: 'catch', controlled: true, fair: true, tick: 6 }
const attempt: Event = { kind: 'attempt', tick: 3 }
function runs(n: number) {
  return Array.from({ length: n }, (_, i): Event[] => [
    { kind: 'attempt', tick: 4 + i * 2 },
    { kind: 'run', tick: 5 + i * 2 }
  ]).flat()
}
function decide(
  events: Event[],
  changes: Partial<typeof release> = {},
  freeHit = false,
  needed = Infinity,
  balls = 0
) {
  const context = { ...c, freeHit }
  const f = fromPhysics(context, {
    release: { ...release, ...changes },
    events: [...events, dead].sort((a, b) => a.tick - b.tick)
  })
  const d = adjudicate(f, context, rules, balls, needed)
  expect(d.runs).toBe(d.bat + sumExtras(d.extras))
  return d
}
const cases: [string, Event[]][] = [
  ['bowled', [broken]],
  ['caught', [bat, caught]],
  ['lbw', [body, projection]],
  ['hitWicket', [{ ...broken, by: 'batter' }]],
  ['runOut', [attempt, safe, { ...broken, by: 'fielder' }]],
  ['stumped', [safe, { ...broken, by: 'keeper' }]]
]
it.each(cases)('%s on a legal ball, no-ball, free hit and after death', (kind, events) => {
  expect(decide(events).wicket).toEqual({ kind, player: 's', bowlerCredit: kind !== 'runOut' })
  for (const d of [
    decide(events, { noBall: true }),
    decide(events, {}, true),
    decide(events, { wide: true }, true)
  ]) {
    expect(d.wicket?.kind).toBe(kind === 'runOut' ? kind : undefined)
  }
  expect(decide(events.map((e) => ({ ...e, tick: e.tick + 25 }))).wicket).toBeNull()
})
it('stumps on a wide but never on a winning penalty or a protected delivery', () => {
  const events = cases[5]![1]
  expect(decide(events, { wide: true })).toMatchObject({
    runs: 1,
    legal: false,
    wicket: { kind: 'stumped' }
  })
  expect(decide(events, { wide: true }, false, 1).wicket).toBeNull()
  expect(decide([broken], { wide: true }).wicket).toBeNull()
  expect(decide([{ ...broken, by: 'batter' }], { wide: true }).wicket?.kind).toBe('hitWicket')
  expect(decide([bat, caught], { wide: true })).toMatchObject({
    legal: true,
    wicket: { kind: 'caught' }
  })
})
it('revokes a wide after contact and applies no-ball priority', () => {
  expect(decide([bat, ground, rope], { noBall: true, wide: true })).toMatchObject({
    runs: 5,
    bat: 4,
    legal: false,
    freeHit: true,
    extras: { noBall: 1, wide: 0 }
  })
  expect(decide([body, ...runs(1)], { wide: true })).toMatchObject({
    legal: true,
    extras: { legBye: 1 }
  })
  expect(decide(runs(2), { wide: true })).toMatchObject({
    runs: 3,
    endsSwapped: false,
    extras: { wide: 3 }
  })
  expect(decide([rope], { wide: true })).toMatchObject({ runs: 5, extras: { wide: 5 } })
  expect(decide([bat, rope], { frontFoot: true }, false, 1)).toMatchObject({
    bat: 0,
    runs: 1,
    deadTick: 0
  })
  expect(decide([bat, rope], {}, false, 2).runs).toBe(6)
})
it('handles byes, qualifying and disallowed leg byes, no-ball and penalties', () => {
  expect(decide(runs(3)).extras.bye).toBe(3)
  expect(decide([body, ...runs(1)], { noBall: true })).toMatchObject({
    runs: 2,
    extras: { noBall: 1, legBye: 1 },
    endsSwapped: true
  })
  expect(decide([{ ...body, shot: false }, rope]).runs).toBe(0)
  expect(decide([{ ...body, shot: false, avoiding: true }, rope]).extras.legBye).toBe(4)
  expect(decide([{ kind: 'penalty', tick: 1 }, bat, ground, rope])).toMatchObject({
    runs: 9,
    bat: 4,
    extras: { penalty: 5 }
  })
})
it('separates running, direct boundaries and overthrows', () => {
  expect(decide([bat, ...runs(4)])).toMatchObject({ bat: 4, boundary: 0 })
  expect(decide([bat, ground, ...runs(1), rope])).toMatchObject({
    bat: 4,
    boundary: 4,
    endsSwapped: false
  })
  expect(decide([bat, ground, ...runs(5), rope])).toMatchObject({
    bat: 5,
    boundary: 0,
    endsSwapped: true
  })
  expect(
    decide([
      bat,
      ...runs(1),
      { ...attempt, tick: 7 },
      { kind: 'throw', tick: 8, crossed: true },
      { kind: 'run', tick: 9 },
      rope
    ])
  ).toMatchObject({ bat: 6, boundary: 0, endsSwapped: false })
  expect(decide([bat, ...runs(1), { kind: 'throw', tick: 8, crossed: false }, rope])).toMatchObject({
    runs: 5,
    endsSwapped: true
  })
  expect(decide([bat, ...runs(3)], {}, false, 2)).toMatchObject({ bat: 2, deadTick: 7 })
})
it('requires fair catch control before ground and cancels crossing', () => {
  for (const events of [
    [caught],
    [bat, ground, caught],
    [bat, { ...caught, fair: false }],
    [bat, { ...caught, controlled: false }],
    [bat, caught, { ...ground, tick: 6 }]
  ]) {
    expect(decide(events).wicket).toBeNull()
  }
  expect(decide([{ ...ground, tick: 1 }, bat, ...runs(1), caught])).toMatchObject({
    bat: 0,
    endsSwapped: false,
    wicket: { kind: 'caught' }
  })
  expect(decide([bat, caught, broken]).wicket?.kind).toBe('bowled')
  expect(decide([bat, caught, { ...broken, by: 'fielder' }]).wicket?.kind).toBe('caught')
})
it('checks LBW contact order and projection', () => {
  for (const events of [
    [projection],
    [bat, body, projection],
    [body, { ...projection, hits: false }],
    [body, { ...projection, pitch: 'leg' as const }],
    [body, { ...projection, impact: 'off' as const }],
    [body, { ...projection, impact: 'leg' as const }]
  ]) {
    expect(decide(events).wicket).toBeNull()
  }
  expect(
    decide([
      { ...body, shot: false },
      { ...projection, pitch: 'full', impact: 'off' }
    ]).wicket?.kind
  ).toBe('lbw')
})
it('requires a fair break, unsafe crease and appropriate phase', () => {
  expect(decide([{ ...broken, by: 'batter', phase: 'later' }]).wicket).toBeNull()
  expect(decide([{ ...broken, fair: false }]).wicket).toBeNull()
  expect(decide([{ ...broken, by: 'fielder' }]).wicket).toBeNull()
  expect(
    decide([attempt, safe, { ...broken, by: 'fielder' }, { ...safe, safe: true, tick: 6 }]).wicket
  ).toBeNull()
  expect(
    decide([attempt, safe, { ...broken, by: 'fielder', crossed: true }], {}, true).wicket?.player
  ).toBe('n')
})
it('enforces field restrictions, integer notation and void delivery', () => {
  expect(decide([], { outside: 3 }, false, Infinity, 35).legal).toBe(false)
  expect(decide([], { outside: 5 }, false, Infinity, 36).legal).toBe(true)
  expect(notation(22)).toBe('3.4')
  expect(adjudicate({ ...c, release, events: [{ ...dead, tick: 0 }] }, c, rules, 0).legal).toBe(false)
})
it('rejects invalid timelines and mismatched context without synthesizing evidence', () => {
  const base: DeliveryFacts = { ...c, release, events: [dead] }
  for (const f of [
    { ...base, events: [] },
    { ...base, sequence: 2 },
    { ...base, events: [dead, bat] },
    { ...base, events: [bat, bat, dead] },
    { ...base, events: [{ kind: 'run', tick: 2 } as Event, dead] },
    { ...base, release: { ...release, tick: NaN } }
  ]) {
    expect(() => adjudicate(f, c, rules, 0)).toThrow()
  }
  expect(decide([ground]).wicket).toBeNull()
})

it('adapts physical observations without deriving a wicket or bat credit from a label', () => {
  const recorder = new EvidenceRecorder(c, release)
  const b = { ...releaseBall(scripts[0]), x: 56.9, y: 0.04, z: 0, vx: 20, vy: -2, vz: 0 }
  recorder.strike(1)
  const result = advance(b, 57, undefined, 'standard', recorder.bounce(2))
  recorder.outcome(3, result)
  expect(adjudicate(recorder.finish(4), c, rules, 0)).toMatchObject({ bat: 4, boundary: 4 })
  const other = new EvidenceRecorder(c, release)
  expect(() => other.outcome(2, 'Stumps')).toThrow()
  other.outcome(3, 'Six')
  expect(adjudicate(other.finish(4), c, rules, 0)).toMatchObject({
    bat: 0,
    extras: { bye: 4 },
    wicket: null
  })
})
it('uses first impact for LBW and the direct keeper exception on no-balls', () => {
  expect(decide([body, { ...bat, tick: 3 }, { ...projection, tick: 4 }]).wicket?.kind).toBe('lbw')
  expect(decide([bat, { ...body, tick: 3 }, { ...projection, tick: 4 }]).wicket).toBeNull()
  expect(decide([attempt, safe, { ...broken, by: 'keeper' }], { noBall: true }).wicket?.kind).toBe(
    'runOut'
  )
  expect(decide([safe, { ...broken, by: 'keeper' }], { noBall: true }).wicket).toBeNull()
})
it('does not win on provisional runs while an airborne fair catch is completed', () => {
  expect(decide([bat, ...runs(2), { ...caught, tick: 9 }], {}, false, 1)).toMatchObject({
    runs: 0,
    wicket: { kind: 'caught' }
  })
})
