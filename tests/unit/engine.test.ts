import { expect, it } from 'vitest'
import { Clock } from '../../src/core/clock'
import { Orbit, presets } from '../../src/camera/orbit'
import { validateGround } from '../../src/engine/assets'
import ground from '../../public/arena.json'

it.each([30,60,120])('advances the same number of ticks at %i fps', fps => {
  const clock = new Clock()
  const ticks: number[] = []
  for (let i=0;i<=fps;i++) clock.frame(i * 1000 / fps,tick => ticks.push(tick))
  expect(ticks).toEqual(Array.from({length:120},(_,index) => index+1))
})

it('holds outstanding ticks while limiting work per frame', () => {
  const clock = new Clock()
  const step = () => {}
  clock.frame(0,step)
  clock.frame(200,step)
  expect(clock.tick).toBe(16)
  clock.frame(200,step)
  expect(clock.tick).toBe(24)
})

it('requires every pause reason to clear and drops suspended time', () => {
  const clock = new Clock()
  const step = () => {}
  clock.frame(0,step)
  clock.suspend('manual')
  clock.suspend('hidden')
  clock.resume('hidden')
  clock.frame(5000,step)
  expect(clock.paused).toBe(true)
  clock.resume('manual')
  clock.frame(6000,step)
  clock.frame(6025,step)
  expect(clock.tick).toBe(3)
})

it('constrains camera position and restores the selected preset', () => {
  const camera = new Orbit()
  camera.select('Wicket')
  camera.move({horizontal:1, vertical:-5, zoom:-20})
  expect(camera.pose.elevation).toBeGreaterThan(0)
  expect(camera.pose.radius).toBeGreaterThan(1)
  camera.select('Wicket')
  expect(camera.pose).toEqual(presets.Wicket)
})

it('accepts the catalog and rejects unsupported or invalid data', () => {
  expect(validateGround(ground)).toEqual(ground)
  for (const patch of [{version:2},{sectors:9999},{radius:NaN},{grass:['green']},{seats:null}]) {
    expect(() => validateGround({...ground,...patch})).toThrow()
  }
})
