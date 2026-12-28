import { it, expect } from 'vitest'
import { MatchManager } from '../../src/core/rules/match'
import { preset, formats, type Team, type Format } from '../../src/core/rules/competition'
import { fromPhysics, type Event, type Context, type DeliveryFacts } from '../../src/core/rules/facts'
import { sumExtras } from '../../src/core/rules/adjudication'

const team = (id: string, n = 11): Team => {
  const order = Array.from({ length: n }, (_, i) => id + i)
  return { id, order, bowlers: order.slice(0, 5) }
}
function match(r = preset('Quick Cricket')) {
  const m = new MatchManager('test', [team('A'), team('B')], r)
  m.setup()
  m.toss('B', 'bowl')
  m.confirm()
  m.startInnings()
  return m
}
const bat: Event = { kind: 'bat', tick: 2 }
const ground: Event = { kind: 'ground', tick: 3 }
const boundary: Event = { kind: 'boundary', tick: 20 }
const bowled: Event = {
  kind: 'break',
  by: 'ball',
  end: 'striker',
  phase: 'stroke',
  crossed: false,
  fair: true,
  tick: 10
}
function run(n = 1): Event[] {
  return Array.from({ length: n }, (_, i): Event[] => [
    { kind: 'attempt', tick: i * 2 + 4 },
    { kind: 'run', tick: i * 2 + 5 }
  ]).flat()
}
function facts(c: Context, events: Event[] = [], extra: Partial<DeliveryFacts['release']> = {}) {
  return fromPhysics(c, {
    release: { tick: 0, frontFoot: false, noBall: false, wide: false, outside: 0, ...extra },
    events: [...events, { kind: 'dead', tick: 30 }]
  })
}
const card = (m: MatchManager) => m.snapshot().innings.at(-1)!
function ball(
  m: MatchManager,
  events: Event[] = [],
  extra: Partial<DeliveryFacts['release']> = {},
  bowler = 'B0'
) {
  return m.resolve(facts(m.prepare(bowler), events, extra))
}
function reconcile(m: MatchManager) {
  for (const s of m.snapshot().innings) {
    const x = s.extras
    expect(s.score).toBe(sumExtras(x) + s.battingCard.reduce((n, b) => n + b.runs, 0))
    expect(s.score).toBe(s.history.reduce((n, h) => n + h.decision.runs, 0))
    expect(s.score).toBe(s.partnerships.reduce((n, p) => n + p.runs, 0))
    expect(s.balls).toBe(s.history.filter((h) => h.decision.legal).length)
    expect(s.balls).toBe(s.bowlingCard.reduce((n, b) => n + b.balls, 0))
    expect(s.wickets).toBe(s.battingCard.filter((b) => b.out).length)
    expect(s.wickets).toBe(s.fall.length)
    expect(s.bowlingCard.reduce((n, b) => n + b.runs, 0)).toBe(s.score - x.bye - x.legBye - x.penalty)
    expect(s.bowlingCard.reduce((n, b) => n + b.wickets, 0)).toBe(
      s.fall.filter((w) => w.wicket.bowlerCredit).length
    )
    expect(s.bowlingCard.every((b) => b.balls <= s.rules.quota * 6)).toBe(true)
  }
}
function dots(m: MatchManager, n: number, bowler = 'B0') {
  for (let i = 0; i < n; i++) ball(m, [], {}, bowler)
}
function fixture(format: Format, seed?: number) {
  const m = match(preset(format))
  for (const side of ['B', 'A']) {
    if (side === 'A') m.startInnings()
    for (let i = 0; i < formats[format] * 6 && m.stage === 'DELIVERY_PREPARATION'; i++) {
      const bowler = side + (Math.floor(i / 6) % 5)
      if (seed === undefined) {
        ball(m, i === 0 && side === 'B' ? [bat, ground, boundary] : [], {}, bowler)
      } else {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        if (seed % 7 === 0) ball(m, [], { wide: true }, bowler)
        if (m.stage !== 'DELIVERY_PREPARATION') break
        if (seed % 11 === 0) ball(m, [bat, ground, boundary], { frontFoot: true }, bowler)
        if (m.stage !== 'DELIVERY_PREPARATION') break
        ball(m, seed % 9 === 0 ? [bowled] : [bat, ...run(seed % 4)], {}, bowler)
      }
    }
  }
  reconcile(m)
  return m.snapshot()
}
it.each(Object.keys(formats) as Format[])('completes %s from toss through final card', (name) => {
  const s = fixture(name)
  expect(s.stage).toBe('RESULTS')
  expect(s.innings.map((c) => c.balls)).toEqual([formats[name] * 6, formats[name] * 6])
  expect(s.result).toMatchObject({ winner: 'A', kind: 'runs', margin: 4 })
  expect(s.innings[0]!.battingCard[0]!.fours).toBe(1)
})
it('reproduces seeded sequences with legal and illegal deliveries', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const format = seed % 2 ? 'Short Match' : 'Quick Cricket'
    const s = fixture(format, seed)
    expect(s.stage).toBe('RESULTS')
    expect(fixture(format, seed)).toEqual(s)
  }
})
it.each([1, 2])('rotates strike for %i runs and again on over completion', (n) => {
  const m = match()
  ball(m, [bat, ...run(n)])
  expect(card(m).striker).toBe(n === 1 ? 'A1' : 'A0')
  dots(m, 4)
  ball(m, [bat, ...run(n)])
  expect(card(m)).toMatchObject({ balls: 6, overs: '1.0', striker: 'A1', runRate: n * 2 })
  reconcile(m)
})
it('preserves 0.5 through illegal balls and consumes a free hit at over end', () => {
  const m = match()
  dots(m, 5)
  ball(m, [], { wide: true })
  expect(card(m).overs).toBe('0.5')
  ball(m, [bat, ground, boundary], { frontFoot: true })
  expect(card(m)).toMatchObject({ score: 6, overs: '0.5', freeHit: true })
  ball(m, [], { noBall: true })
  ball(m, [], { wide: true })
  expect(card(m).freeHit).toBe(true)
  ball(m, [bowled])
  expect(card(m)).toMatchObject({ score: 8, wickets: 0, freeHit: false, striker: 'A1', overs: '1.0' })
  expect(card(m).bowlingCard[0]).toMatchObject({ runs: 8, wides: 2, noBalls: 2, maidens: 0 })
  reconcile(m)
})
it('credits one run out at the correct end during a free hit', () => {
  const m = match()
  ball(m, [], { noBall: true })
  ball(m, [
    bat,
    ...run(),
    { kind: 'attempt', tick: 7 },
    { kind: 'grounded', tick: 8, end: 'striker', safe: false },
    { ...bowled, by: 'fielder' }
  ])
  expect(card(m)).toMatchObject({ striker: 'A2', nonStriker: 'A0', wickets: 1, score: 2 })
  expect(card(m).fall[0]!.wicket).toMatchObject({ player: 'A1', bowlerCredit: false })
  expect(card(m).partnerships).toHaveLength(2)
  reconcile(m)
})
it('awards a maiden with uncharged byes and leg byes', () => {
  const m = match()
  ball(m, run(2))
  ball(m, [{ kind: 'body', tick: 1, part: 'pad', shot: true, avoiding: false }, ...run(1)])
  dots(m, 4)
  expect(card(m).bowlingCard[0]).toMatchObject({ maidens: 1, runs: 0 })
  reconcile(m)
})
it('enforces quota independently of consecutive and mid-over changes', () => {
  const m = match(preset('Short Match'))
  ball(m)
  expect(() => m.prepare('B1')).toThrow()
  dots(m, 5)
  dots(m, 6, 'B1')
  expect(() => m.prepare('B0')).toThrow()
  const q = match(preset('Standard Match'))
  dots(q, 6)
  expect(() => q.prepare('B0')).toThrow()
  expect(() => q.prepare('A0')).toThrow()
  dots(q, 6, 'B1')
  ball(q)
  reconcile(q)
  reconcile(m)
})
it('replaces before swapping ends and skips replacement on the last ball', () => {
  const m = match()
  dots(m, 5)
  ball(m, [bowled])
  expect(card(m)).toMatchObject({ striker: 'A1', nonStriker: 'A2' })
  dots(m, 5, 'B1')
  ball(m, [bowled], {}, 'B1')
  expect(m.stage).toBe('INNINGS_BREAK')
  expect(card(m).battingCard.filter((b) => b.entered)).toHaveLength(3)
  reconcile(m)
})
it('caps wickets and forms a chase target after early all out', () => {
  const m = match()
  for (let i = 0; i < 10; i++) ball(m, [bowled], {}, i < 6 ? 'B0' : 'B1')
  expect(card(m)).toMatchObject({ complete: true, wickets: 10, balls: 10 })
  m.startInnings()
  expect(card(m)).toMatchObject({ target: 1, requiredRate: 0.5 })
  ball(m, [bowled], { wide: true }, 'A0')
  expect(m.snapshot().result).toMatchObject({ kind: 'wickets', winner: 'B', margin: 10 })
  expect(card(m).balls).toBe(0)
  reconcile(m)
})
it('wins on last ball and counts the whole winning boundary', () => {
  const m = match(preset('Super Over'))
  dots(m, 6)
  m.startInnings()
  dots(m, 5, 'A0')
  ball(m, [bat, boundary], {}, 'A0')
  expect(card(m)).toMatchObject({ score: 6, balls: 6, wickets: 0 })
  expect(m.snapshot().result).toMatchObject({ kind: 'wickets', margin: 2 })
  reconcile(m)
})
it.each([0, 1, 2])('ends tied after %i extra rounds', (superOvers) => {
  const m = match(preset('Super Over', { superOvers }))
  for (let i = 0; i < (superOvers + 1) * 2; i++) {
    if (i) m.startInnings()
    const id = card(m).fielding + '0'
    ball(m, [bowled], {}, id)
    ball(m, [bowled], {}, id)
    expect(card(m)).toMatchObject({ score: 0, balls: 2, wickets: 2 })
  }
  expect(m.snapshot().result).toMatchObject({ kind: 'tie', round: superOvers })
  reconcile(m)
})
it('repeats until a deciding Super Over without merging scores', () => {
  const m = match(preset('Quick Cricket', { superOvers: 'repeat' }))
  for (let i = 0; i < 6; i++) {
    if (i) m.startInnings()
    const id = card(m).fielding
    if (i === 5) ball(m, [], { noBall: true }, id + '0')
    else {
      dots(m, 6, id + '0')
      if (i < 2) dots(m, 6, id + '1')
    }
  }
  expect(m.snapshot().innings.map((s) => s.batting)).toEqual(['A', 'B', 'B', 'A', 'A', 'B'])
  expect(m.snapshot().result).toMatchObject({ winner: 'B', round: 2 })
  reconcile(m)
})
it('rejects duplicates, stale context and late scoring, isolates replay and snapshots', () => {
  const m = match(preset('Super Over'))
  const f = facts(m.prepare('B0'))
  m.pause()
  expect(() => m.resolve(f)).toThrow()
  m.resume()
  const before = m.snapshot()
  expect(() => m.resolve({ ...f, sequence: 2 })).toThrow()
  expect(() => m.resolve({ ...f, freeHit: true })).toThrow()
  expect(m.snapshot()).toEqual(before)
  m.resolve(f)
  expect(() => m.resolve(f)).toThrow()
  const next = facts(m.prepare('B0'))
  expect(() => m.resolve(f)).toThrow()
  m.resolve(next)
  dots(m, 4)
  m.startInnings()
  const last = facts(m.prepare('A0'), [], { wide: true })
  m.resolve(last)
  const after = m.snapshot()
  expect(() => m.resolve(last)).toThrow()
  expect(() => m.prepare('A0')).toThrow()
  expect(() => m.abandon()).toThrow()
  m.replay(last.deliveryId).facts.events.length = 0
  last.events.length = 0
  m.snapshot().innings[0]!.score = 99
  expect(m.snapshot()).toEqual(after)
  expect(after.trace.filter((s) => s === 'RESULTS')).toHaveLength(1)
  reconcile(m)
})
it('supports abandonment, roster validation and reduced sides', () => {
  expect(() => match(preset('Quick Cricket', { quota: 0 }))).toThrow()
  expect(() => new MatchManager('m', [team('A'), team('A')], preset('Super Over'))).toThrow()
  const m = new MatchManager('m', [team('A', 3), team('B', 3)], preset('Quick Cricket'))
  expect(() => m.startInnings()).toThrow()
  m.setup()
  m.toss('A', 'bat')
  m.confirm()
  m.startInnings()
  expect(card(m).limit).toBe(2)
  m.pause()
  m.abandon()
  expect(m.snapshot().result?.kind).toBe('abandoned')
})
it('applies a custom competition version and records dead-before-play without a ball faced', () => {
  const m = match(
    preset('Quick Cricket', {
      wide: 2,
      noBall: 2,
      freeHits: false,
      powerplay: 0,
      quota: 2,
      consecutive: true
    })
  )
  const voided = facts(m.prepare('B0'))
  voided.events[0]!.tick = 0
  m.resolve(voided)
  expect(card(m).battingCard[0]!.balls).toBe(0)
  ball(m, [], { wide: true })
  ball(m, [], { noBall: true })
  ball(m, [bowled])
  expect(card(m)).toMatchObject({ score: 4, wickets: 1, freeHit: false })
  dots(m, 6)
  expect(card(m).overs).toBe('1.1')
  reconcile(m)
})
it('keeps a complete card stable through a break and permits abandonment there', () => {
  const m = match(preset('Super Over'))
  dots(m, 6)
  const score = card(m)
  expect(() => m.prepare('A0')).toThrow()
  m.abandon()
  expect(card(m)).toEqual(score)
  expect(m.snapshot().result?.kind).toBe('abandoned')
})
