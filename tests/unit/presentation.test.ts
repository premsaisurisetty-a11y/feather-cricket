import { test, expect } from 'vitest'
import {
  parsePreferences,
  preferred,
  validatePreferences,
  gain,
  pixelScale
} from '../../src/presentation/preferences'
import { AudioMixer } from '../../src/presentation/audio'
import { highlights, Commentary, scoreboard, award } from '../../src/presentation/broadcast'
import { Recorder, ReplayClock, maxFrames, stride } from '../../src/presentation/replay'
import { Course, lessons } from '../../src/presentation/lessons'
import { QuickMatch, defaults } from '../../src/core/quick/game'
import { extras, type Decision } from '../../src/core/rules/adjudication'
import { play } from '../quickFixture'

const decision: Decision = {
  runs: 0,
  bat: 0,
  wicket: null,
  extras: extras(),
  legal: true,
  freeHit: false,
  boundary: 0,
  endsSwapped: false,
  deadTick: 5
}
const none = { dive: false, margin: Infinity, usedPower: false, winner: false, nearCatch: false }
test('preferences validate corrupt data, respect mute and keep channels independent', () => {
  expect(parsePreferences('{')).toEqual(preferred)
  const p = validatePreferences({
    master: 120,
    music: 14,
    effects: -20,
    quality: 'garbage',
    motion: true
  })
  expect(p).toMatchObject({ master: 100, music: 14, effects: 0, quality: 'Standard', motion: true })
  expect(gain(p, 'music')).toBe(0.14)
  expect(gain({ ...p, mute: true }, 'music')).toBe(0)
  expect(pixelScale('Low')).toBeLessThan(pixelScale('Standard'))
})
test('audio is safe before user activation and during a synthetic event', async () => {
  const mixer = new AudioMixer(() => preferred)
  await mixer.unlock({ isTrusted: false })
  expect(() => {
    mixer.menuMusic(true)
    mixer.play('bat')
    mixer.play('victory')
  }).not.toThrow()
})
test('only observed facts produce each highlight tag', () => {
  expect(highlights(decision, none)).toEqual([])
  expect(highlights({ ...decision, boundary: 4 }, none)).toEqual(['Four'])
  expect(highlights({ ...decision, boundary: 6 }, { ...none, usedPower: true, winner: true })).toEqual([
    'Six',
    'Feather Power',
    'Match winner'
  ])
  expect(
    highlights(
      { ...decision, wicket: { kind: 'caught', player: 'H-01', bowlerCredit: true } },
      { ...none, dive: true }
    )
  ).toEqual(['Wicket', 'Diving catch'])
  expect(
    highlights(
      { ...decision, wicket: { kind: 'runOut', player: 'H-01', bowlerCredit: false } },
      { ...none, margin: 0.35 }
    )
  ).toEqual(['Wicket', 'Close run-out'])
  expect(highlights(decision, { ...none, dive: true, margin: 0.3 })).toEqual([])
})
test('broadcast figures use the authoritative innings and commentary deduplicates a delivery', () => {
  const g = new QuickMatch({ ...defaults })
  g.toss('bat')
  expect(scoreboard(g)).toMatchObject({
    score: g.card.score,
    wickets: g.card.wickets,
    overs: g.card.overs
  })
  const caption = new Commentary()
  const facts = {
    ...g.context,
    release: { tick: 0, frontFoot: false, noBall: false, wide: false, outside: 0 },
    events: []
  }
  const first = caption.delivery(facts, { ...decision, boundary: 4 }, none, { finalOver: false })
  expect(first).toContain('four')
  expect(caption.delivery(facts, { ...decision, boundary: 6 }, none, { finalOver: true })).toBe(first)
  const played = play(defaults).game
  const score = played.snapshot
  expect(award(score)).toEqual(award(structuredClone(score)))
})
test('visual replay has bounded memory and can pause, slow and skip without adjudication', () => {
  const g = play({ ...defaults, format: 'Super Over' }).game
  const ref = structuredClone(g.snapshot)
  const r = new Recorder()
  r.begin(g)
  for (let i = 0; i < maxFrames * 15; i += 5) r.observe(g, i)
  const history = g.card.history.length
  r.finish(g, 2000)
  expect(r.latest?.frames.length).toBe(maxFrames * stride)
  expect(r.bytes).toBeLessThanOrEqual(2 * maxFrames * stride * 4)
  const clock = new ReplayClock(152)
  clock.step(0)
  clock.step(50)
  const first = clock.position
  clock.paused = true
  clock.step(100)
  expect(clock.position).toBe(first)
  clock.paused = false
  clock.speed = 0.5
  clock.step(150)
  expect(clock.position - first).toBeCloseTo(first / 2)
  expect(g.card.history).toHaveLength(history)
  expect(g.snapshot).toEqual(ref)
})
test('tutorial success, retry and skip reflect actual goals', () => {
  const course = new Course()
  expect(lessons).toHaveLength(10)
  course.start(0)
  expect(course.observe(['block'])).toBe(false)
  expect(course.observe(['timed'])).toBe(true)
  expect(course.observe(['timed'])).toBe(false)
  course.retry()
  expect(course.observe(['timed'])).toBe(true)
  course.skip()
  expect(course.lesson).toBeUndefined()
})
