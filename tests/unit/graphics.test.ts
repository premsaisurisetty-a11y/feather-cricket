import { describe, expect, it } from 'vitest'
import { AdaptiveResolution, farPose, graphics } from '../../src/presentation/graphics'
import { parsePreferences, validatePreferences } from '../../src/presentation/preferences'
import { play } from '../quickFixture'
import { Recorder, maxFrames, stride } from '../../src/presentation/replay'
import { levels } from '../../src/core/quick/ai'

describe('graphics and timing', () => {
  it('preserves preferences and uses fixed scale for older records', () => {
    expect(parsePreferences('{"quality":"High"}')).toMatchObject({ quality: 'High', adaptive: false })
    expect(validatePreferences({ quality: 'Ultra', adaptive: 'on' })).toMatchObject({
      quality: 'Standard', adaptive: false
    })
    expect(validatePreferences({ quality: 'Low', adaptive: true })).toMatchObject({
      quality: 'Low', adaptive: true
    })
  })

  it('bounds adaptation and adds a cooldown before another adjustment', () => {
    for (const quality of ['Low', 'Standard', 'High'] as const) {
      const control = new AdaptiveResolution(quality)
      let now = 0
      for (let i = 0; i < 17; i++) expect(control.sample(51, now += 51, 33)).toBe(false)
      expect(control.sample(51, now += 51, 33)).toBe(true)
      for (let i = 0; i < 20; i++) expect(control.sample(51, now += 51, 33)).toBe(false)
      for (let i = 0; i < 300; i++) control.sample(51, now += 51, 33)
      expect(control.scale).toBe(graphics[quality].floor)
      control.sample(2000, now += 2000, 33)
      expect(control.scale).toBe(graphics[quality].floor)
      for (let i = 0; i < 1300; i++) control.sample(16, now += 16, 33)
      expect(control.scale).toBe(graphics[quality].scale)
    }
  })

  it('uses hysteresis for distant animation scheduling', () => {
    expect(farPose(false, 32 ** 2)).toBe(true)
    expect(farPose(true, 29 ** 2)).toBe(true)
    expect(farPose(false, 29 ** 2)).toBe(false)
    expect(farPose(true, 23 ** 2)).toBe(false)
  })

  it('retains the newest replay frames in order after the buffer wraps', () => {
    const { game } = play({ seed: 4 })
    const recorder = new Recorder(true)
    recorder.begin(game)
    const bowler = game.field.players[0]!
    for (let i = 1; i <= 200; i++) {
      bowler.x = i
      recorder.observe(game, i * 5)
    }
    recorder.finish(game, 1001)
    const samples = recorder.latest!.frames
    expect(samples.length).toBe(maxFrames * stride)
    expect(samples[3]).toBe(50)
    expect(samples[(maxFrames - 2) * stride + 3]).toBe(200)
    expect(samples[(maxFrames - 1) * stride + 3]).toBe(200)
    expect(recorder.bytes).toBe(maxFrames * stride * 4 + samples.byteLength)
  })

  it.each(levels)('preserves scoring and delivery history across drawing frequencies at %s', (level) => {
    const options = { level, seed: 19, featherPower: true }
    const source = play(options, 120).game.snapshot
    for (const fps of [30, 60, 144]) expect(play(options, fps).game.snapshot).toEqual(source)
  })
})
