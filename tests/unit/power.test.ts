import { expect, test } from 'vitest'
import { abilities, acceleration, powerFor } from '../../src/core/power/abilities'
import { chargeFor, PowerMeter } from '../../src/core/power/meter'
import { clubs } from '../../src/core/teams/clubs'
import { generate, deliveries, target, standard } from '../../src/core/delivery'
import { advance, scripts, release } from '../../src/core/ball'
import { Practice, timing } from '../../src/core/practice'
import { adjudicate } from '../../src/core/rules/adjudication'
import { preset } from '../../src/core/rules/competition'
import type { DeliveryFacts } from '../../src/core/rules/facts'
import { Running } from '../../src/core/quick/running'
import { Field, layout } from '../../src/core/quick/field'
import { skill, Random } from '../../src/core/quick/ai'

const action = { team: 'united', player: 'H-01', delivery: 'innings/delivery', tick: 30, blocked: '' }

test('versioned powers cover all franchises and use distinct curves', () => {
  expect(new Set(abilities.map((a) => a.id)).size).toBe(12)
  expect(new Set(abilities.map((a) => a.team))).toEqual(new Set(clubs.map((c) => c.id)))
  for (const club of clubs) {
    const a = powerFor(club.id)
    expect(a).toMatchObject({ cost: 100, cooldown: 2, version: 1 })
    expect(a.description && a.activation && a.expiry && a.icon).toBeTruthy()
  }
  const speeds = ['united', 'rangers', 'stars'].map((team) => {
    const a = powerFor(team)
    if (a.modifier.kind !== 'run') throw Error('Expected running power')
    return [0, 42].map((age) =>
      acceleration(a.modifier as Extract<typeof a.modifier, { kind: 'run' }>, age, a.ticks)
    )
  })
  expect(speeds[0]![0]).toBeLessThan(speeds[0]![1]!)
  expect(speeds[1]![0]).toBeGreaterThan(speeds[1]![1]!)
  expect(speeds[2]![0]).toBeGreaterThan(speeds[1]![0]!)
})

test('threshold, delivery binding, expiry, cooldown, bounds and duplicate protection', () => {
  const meter = new PowerMeter(powerFor('united'), true)
  expect(meter.activate(action)).toMatch(/full charge/)
  meter.resolve('d0', 99)
  meter.resolve('d0', 100)
  expect(meter.percent).toBe(99)
  expect(meter.activate(action)).toMatch(/full charge/)
  meter.resolve('d1', 8)
  expect(meter.percent).toBe(100)
  expect(meter.activate({ ...action, team: 'titans' })).toBe('Ineligible player')
  expect(meter.activate({ ...action, blocked: 'Wait for a run' })).toBe('Wait for a run')
  expect(meter.percent).toBe(100)
  expect(meter.activate(action)).toBe('')
  expect(meter.percent).toBe(0)
  expect(meter.activate(action)).toBe('Already active')
  expect(meter.modifier('stale', 35)).toBeUndefined()
  expect(meter.modifier(action.delivery, 179)).toBeDefined()
  expect(meter.modifier(action.delivery, 180)).toBeUndefined()
  meter.resolve(action.delivery, 40)
  expect(meter.cooldown).toBe(2)
  meter.resolve('later', 100)
  expect(meter.activate({ ...action, delivery: 'new' })).toMatch(/Cooldown/)
  meter.resolve('later', 100)
  expect(meter.cooldown).toBe(1)
  meter.resolve('new', 0)
  expect(meter.activate(action)).toMatch(/next delivery/)
  expect(meter.activate({ ...action, delivery: 'next innings/d1' })).toBe('')
  const classic = new PowerMeter(powerFor('united'), false)
  classic.resolve('d1', 100)
  expect(classic.activate(action)).toBe('Classic mode')
  expect(classic.percent).toBe(0)
})

const facts: DeliveryFacts = {
  matchId: 'test',
  inningsId: 'i1',
  deliveryId: 'd1',
  sequence: 1,
  striker: 'a',
  nonStriker: 'b',
  bowler: 'c',
  freeHit: false,
  release: { tick: 0, frontFoot: false, noBall: false, wide: false, outside: 0 },
  events: [
    { kind: 'bat', tick: 1 },
    { kind: 'catch', tick: 4, controlled: true, fair: true },
    { kind: 'dead', tick: 5 }
  ]
}

test('only adjudicated wickets charge and illegal deliveries cannot earn accuracy credit', () => {
  const rules = preset('Quick Cricket')
  const valid = adjudicate(facts, facts, rules, 0)
  expect(chargeFor(facts, valid, 'Perfect', 0.5, false)).toEqual({ batting: 40, fielding: 84 })
  const noBall = { ...facts, release: { ...facts.release, noBall: true } }
  expect(chargeFor(noBall, adjudicate(noBall, noBall, rules, 0), 'Good', 0.2, false)).toEqual({
    batting: 30,
    fielding: 0
  })
  const freeHit = { ...facts, freeHit: true }
  expect(chargeFor(freeHit, adjudicate(freeHit, freeHit, rules, 0), 'Early', 8, false)).toEqual({
    batting: 0,
    fielding: 0
  })
})

test('run boosts change movement with normal grounding and no automatic runs', () => {
  const plain = new Running('a', 'b'),
    enhanced = new Running('a', 'b')
  enhanced.pair.forEach((r) => (r.boost = 0.4))
  for (const running of [plain, enhanced]) {
    running.call()
    for (let i = 0; i < 50; i++) running.step()
  }
  expect(enhanced.pair[0].z).toBeGreaterThan(plain.pair[0].z)
  expect(enhanced.completed).toBe(0)
  expect(enhanced.evidence('nonStriker', 10, 'fielder')[0]).toMatchObject({ safe: false })
})

test('bowling modifiers alter physical launch values without guaranteeing a wicket', () => {
  const aim = target(0.65, -4)
  const seam = deliveries[0]!,
    spin = deliveries.find((d) => d.spin)!
  const bowl = (delivery: typeof seam, boost?: Parameters<typeof generate>[7]) =>
    generate(delivery, aim, 0.8, 0, 100, 91, standard, boost)
  const thunder = bowl(seam, { pace: 1.11 })
  expect(thunder.speed).toBeGreaterThan(bowl(seam).speed)
  const thunderFlight = { ...thunder.ball }
  const outcomes = []
  for (let tick = 0; tick < 240 && thunderFlight.z > -11; tick++) {
    outcomes.push(advance(thunderFlight, 57))
  }
  expect(thunderFlight.z).toBeLessThanOrEqual(-11)
  expect(outcomes).not.toContain('Stumps')
  expect(bowl(spin, { spin: 1.34 }).ball.spin).not.toEqual(bowl(spin).ball.spin)
  const landing = (boost?: Parameters<typeof generate>[7]) => {
    const ball = bowl(seam, boost).ball
    let point = aim
    for (let i = 0; i < 200 && !ball.grounded; i++)
      advance(ball, 57, undefined, 'standard', (hit) => {
        point = hit
      })
    return Math.hypot(point.x - aim.x, point.z - aim.z)
  }
  expect(landing({ precision: 0.54 })).toBeLessThan(landing())
})

test('power shots still require contact and an accurate swing', () => {
  const shot = new Practice(scripts[0])
  shot.boost = { kind: 'bat', impulse: 1.21 }
  shot.play({ stroke: 'Straight drive', aim: 0, power: 1, hand: 1 })
  while (!shot.result) shot.step()
  expect(shot.impact).toBe('')
  expect(shot.powerApplied).toBe(false)
  expect(shot.result).not.toBe('Six')
})

test('aerial and slide powers preserve interception distance and catch skill', () => {
  const ids = Array.from({ length: 11 }, (_, i) => String(i))
  const field = new Field(ids, layout('Balanced', 5), skill('Normal'), new Random(91), false)
  const p = field.players[1]!
  field.power = { player: p.id, aerial: 0.22 }
  const b = { ...release(scripts[0]), x: p.x + 0.1, z: p.z, y: 1.7 }
  const r = new Running('a', 'b')
  const events: DeliveryFacts['events'] = []
  field.step(b, r, 10, events, true, false)
  expect(events.some((e) => e.kind === 'catch')).toBe(false)
  const chance = { ...release(scripts[0]), x: p.x + 0.98, y: 1.7, z: p.z }
  const regularReach = new Field(ids, layout('Balanced', 5), skill('Normal'), new Random(91), true)
  const aerialReach = new Field(ids, layout('Balanced', 5), skill('Normal'), new Random(91), true)
  aerialReach.power = { player: p.id, aerial: 0.22 }
  const regularEvents: DeliveryFacts['events'] = [],
    aerialEvents: DeliveryFacts['events'] = []
  regularReach.step({ ...chance }, r, 10, regularEvents, true, false)
  aerialReach.step({ ...chance }, r, 10, aerialEvents, true, false)
  expect(regularEvents).not.toContainEqual(expect.objectContaining({ kind: 'catch' }))
  expect(aerialEvents).toContainEqual(expect.objectContaining({ kind: 'catch' }))
  field.power = { player: p.id, slide: 0.28 }
  const far = { ...b, x: 55, z: 0, y: 0.1 }
  field.step(far, r, 20, events, false, false)
  expect(field.powerApplied).toBe(false)
  expect(field.holder).toBe(-1)
  const ordinary = new Field(ids, layout('Balanced', 5), skill('Normal'), new Random(91), false)
  const boosted = new Field(ids, layout('Balanced', 5), skill('Normal'), new Random(91), false)
  for (const [index, f] of [ordinary, boosted].entries()) {
    const fielder = f.players[1]!
    fielder.move({ x: fielder.x + 4, z: fielder.z }, f.players, true, index ? 0.28 : 0)
  }
  expect(boosted.players[1]!.x).toBeGreaterThan(ordinary.players[1]!.x)
})

test('each batting modifier changes a reachable contact without changing its timing grade', () => {
  function hit(
    stroke: Parameters<Practice['play']>[0]['stroke'],
    delta: number,
    boost?: Practice['boost']
  ) {
    const shot = new Practice(scripts[0])
    shot.boost = boost
    while (!shot.impact && !shot.result) {
      if (shot.tick === shot.target + delta) shot.play({ stroke, aim: 0, power: 1, hand: 1 })
      shot.step()
    }
    return shot
  }
  const drive = hit('Straight drive', -2)
  const smash = hit('Straight drive', -2, { kind: 'bat', impulse: 1.21 })
  const royal = hit('Straight drive', -2, { kind: 'bat', direction: 0.55 })
  const block = hit('Defensive block', -2)
  const shield = hit('Defensive block', -2, { kind: 'bat', defence: 0.73 })
  const early = hit('Defensive block', -14)
  const focus = hit('Defensive block', -14, { kind: 'bat', timing: 2 })
  expect(smash.impact).toBe('Ground shot')
  expect(smash.ball.vz).toBeGreaterThan(drive.ball.vz)
  expect(Math.abs(royal.ball.vx)).toBeLessThan(Math.abs(drive.ball.vx))
  expect(shield.ball.vz).toBeLessThan(block.ball.vz)
  expect(early.impact).toBe('')
  expect(focus.impact).toBe('Edge')
  expect(timing(focus.swing!.delta)).toBe('Too Early')
  expect([-16, -9, -4, 0, 9, 16].map(timing)).toEqual([
    'Too Early',
    'Early',
    'Good',
    'Perfect',
    'Late',
    'Too Late'
  ])
})
