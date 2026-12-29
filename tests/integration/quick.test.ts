import { expect, it } from 'vitest'
import { play } from '../quickFixture'
import { QuickMatch, defaults } from '../../src/core/quick/game'
import { formats, type Format } from '../../src/core/rules/competition'
import {
  Random,
  levels,
  skill,
  intent,
  batAI,
  bowlAI,
  formationAI,
  safeCall
} from '../../src/core/quick/ai'
import { release, scripts } from '../../src/core/ball'

it.each(Object.keys(formats) as Format[])(
  'finishes %s exclusively through submitted deliveries',
  (format) => {
    const { game: g } = play({ format, level: 'Easy' })
    expect(g.snapshot.innings).toHaveLength(2)
    for (const s of g.snapshot.innings) {
      expect(s.complete).toBe(true)
      expect(s.score).toBe(s.history.reduce((n, h) => n + h.decision.runs, 0))
      expect(s.balls).toBe(s.history.filter((h) => h.decision.legal).length)
      expect(new Set(s.history.map((h) => h.facts.deliveryId)).size).toBe(s.history.length)
      expect(s.history.every((h) => h.facts.events.at(-1)?.kind === 'dead')).toBe(true)
      expect(s.history.every((h) => h.facts.release.outside <= s.rules.outsideLate)).toBe(true)
      if (s.balls > 6) expect(s.bowlingCard.filter((b) => b.balls).length).toBeGreaterThan(1)
    }
    const before = g.snapshot
    g.step()
    g.begin()
    g.next()
    expect(g.match.snapshot()).toEqual(before)
    expect(() => g.match.resolve(g.card.history[0]!.facts)).toThrow()
  }
)
it('restarts with identical physical history at 30, 60 and 144 Hz', () => {
  const a = play({}, 30)
  for (const rate of [60, 144]) {
    const b = play({}, rate)
    expect(a.ticks).toBe(b.ticks)
    expect(a.game.snapshot).toEqual(b.game.snapshot)
  }
})
it('plays a chase, defense and tie with the same input policy', () => {
  expect(play({ level: 'Beginner', seed: 0 }).game.snapshot.result?.kind).toBe('wickets')
  expect(play({ level: 'Easy', seed: 1 }).game.snapshot.result?.kind).toBe('runs')
  expect(play({ level: 'Easy', seed: 13 }).game.snapshot.result?.kind).toBe('tie')
})
it('measures a front foot extra, preserves the free hit and freezes during pause', () => {
  const g = new QuickMatch()
  g.toss('bowl')
  g.begin()
  g.pause(true)
  for (let i = 0; i < 150; i++) g.step()
  expect(g.bowl.age).toBe(0)
  g.pause(false)
  for (let i = 0; i < 2500 && g.moving; i++) g.step()
  expect(g.last?.extras.noBall).toBe(1)
  expect(g.card.balls).toBe(0)
  g.next()
  expect(g.context.freeHit).toBe(true)
})
it.each(levels)('%s waits for observations and cannot see later field inputs', (level) => {
  function observe() {
    const g = new QuickMatch({ ...defaults, level })
    g.toss('bowl')
    g.begin()
    for (let i = 0; i < 126; i++) g.step()
    g.release()
    for (let i = 1; i < skill(level).delay; i++) g.step()
    expect(g.aiShot).toBeUndefined()
    g.step()
    expect(g.aiShot).toBeDefined()
    return g
  }
  const a = observe(),
    b = observe()
  a.field.steer = { x: 1, z: 0 }
  a.field.catchTicks = 40
  a.step()
  b.step()
  expect(a.aiShot).toEqual(b.aiShot)
  expect(a.shot!.ball).toEqual(b.shot!.ball)
})
it('compares six seeded timing and release error cohorts', () => {
  const g = new QuickMatch()
  g.toss('bat')
  let previous = Infinity,
    priorRelease = Infinity
  for (const level of levels) {
    const cpu = skill(level),
      random = new Random(523)
    let total = 0,
      off = 0,
      last = -1
    const seen = new Set<number>()
    for (let i = 0; i < 200; i++) {
      const shot = batAI(release(scripts[1]), g.field.players, g.situation, cpu, random)
      total += Math.abs(shot.delta)
      const delivery = bowlAI(g.situation, cpu, random, last, 90, 'Balanced')
      expect(delivery.index).not.toBe(last)
      last = delivery.index
      seen.add(last)
      off += Math.abs(delivery.delta)
    }
    expect(seen.size).toBe(12)
    expect(total).toBeLessThan(previous)
    previous = total
    expect(off).toBeLessThan(priorRelease)
    priorRelease = off
  }
})
it('adjusts risk, placement and run calls to the situation', () => {
  const g = new QuickMatch()
  g.toss('bat')
  const s = { ...g.situation, wickets: 1, order: 9 },
    late = { ...s, remaining: 4, rate: 14 }
  const cpu = skill('Legendary')
  expect(intent(late)).toBeGreaterThan(intent(s))
  expect(formationAI(late, cpu, new Random(1))).toBe('Final-over defense')
  expect(formationAI(s, cpu, new Random(1))).toBe('Aggressive')
  expect(safeCall(g.runners, 1, late, cpu)).toBe(false)
  expect(safeCall(g.runners, 4, late, cpu)).toBe(true)
})
it('accepts legal repositioning only between deliveries and enforces the ring', () => {
  const g = new QuickMatch()
  g.toss('bowl')
  g.arrange('Defensive')
  expect(g.place(2, 44, 0)).toBe(false)
  expect(g.place(2, 19, 0)).toBe(true)
  expect(g.place(3, 19, 0)).toBe(false)
  g.begin()
  expect(g.place(3, 16, 1)).toBe(false)
})
