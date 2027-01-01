import { expect, it } from 'vitest'
import { actions, config, contact, rest, sample } from '../../src/characters/rig'
import { QuickMatch, defaults } from '../../src/core/quick/game'
import { strokes } from '../../src/core/practice'
import { swipe } from '../../src/input/swipe'
import { ease, replayAngle, turn } from '../../src/presentation/motion'
import { Recorder } from '../../src/presentation/replay'
import { flightBlend } from '../../src/engine/tracking'
import { contactSound } from '../../src/presentation/audio'

it('recognizes a bounded cardinal stroke or aim intent, rejecting taps, diagonals and long drags', () => {
  expect(swipe(7, -4, 80)).toBeUndefined()
  expect(swipe(50, 46, 80)).toBeUndefined()
  expect(swipe(0, 120, 700)).toBeUndefined()
  expect(swipe(-180, 15, 200)).toEqual({ aim: -30 })
  expect(swipe(36, 7, 200)).toEqual({ aim: 10 })
  expect(swipe(9, -60, 170)).toEqual({ stroke: 'Lofted drive' })
  expect(swipe(3, 60, 170)).toEqual({ stroke: 'Defensive block' })
})

it('uses all 14 authored contact poses with distinct handed stroke movements', () => {
  const player = config('Pigeon')
  const fingerprints = new Set()
  for (const action of actions) {
    if (!Object.hasOwn(strokes, action)) continue
    const prep = rest(), strike = rest(), finish = rest(), left = rest()
    sample(player, action, 32, prep)
    sample(player, action, contact, strike)
    sample(player, action, 106, finish)
    sample(player, action, contact, left, -1)
    expect(prep.bat).not.toEqual(strike.bat)
    expect(strike.bat).not.toEqual(finish.bat)
    expect(left.bat[2]).toBeCloseTo(-strike.bat[2])
    fingerprints.add(JSON.stringify([strike.bat, finish.bat, strike.torso]))
  }
  expect(fingerprints.size).toBe(14)
})

it('uses bounded camera easing, short yaw rotation and evidence-specific replay angles', () => {
  expect([ease(-1), ease(0.5), ease(2)]).toEqual([0, 0.5, 1])
  expect(turn(179 * Math.PI / 180, -179 * Math.PI / 180, 0.5)).toBeCloseTo(Math.PI)
  expect(flightBlend(6, true)).toBe(0)
  expect(flightBlend(70, true)).toBeGreaterThan(flightBlend(70, false))
  expect(flightBlend(130, false)).toBe(1)
  expect(replayAngle(['Close run-out', 'Wicket'], false)).toBe('Wide')
  expect(replayAngle(['Wicket'], false)).toBe('Reverse')
  expect(replayAngle(['Diving catch', 'Wicket'], false)).toBe('Follow')
  expect(replayAngle(['Six'], true)).toBe('Wide')
})

it('records the authorized blade location for replay without changing the live score', () => {
  const game = new QuickMatch({ ...defaults, format: 'Super Over', level: 'Easy' })
  game.toss('bat')
  game.begin()
  const recorder = new Recorder()
  recorder.begin(game)
  let blade
  for (let i = 1; i < 1200 && game.moving; i++) {
    if (game.shot && game.shot.tick === game.shot.target) game.swing()
    game.step()
    if (game.shot && game.shot.marker >= 0) blade ??= game.shot.blade(game.shot.marker)
    recorder.observe(game, i)
    if (!game.moving) {
      const card = game.snapshot
      recorder.finish(game, i)
      expect(game.snapshot).toEqual(card)
    }
  }
  expect(blade).toBeDefined()
  expect(recorder.latest?.contact?.blade).toEqual(blade)
  expect(recorder.latest?.contact?.frame).toBeGreaterThan(0)
})

it('maps actual contact kinds to distinct effects without manufacturing a result', () => {
  expect(contactSound('Edge', 0)).toBe('edge')
  expect(contactSound('Block', 0)).toBe('block')
  expect(contactSound('Ground shot', 0)).toBe('clean')
  expect(contactSound('Lofted', 6)).toBe('bat')
})
