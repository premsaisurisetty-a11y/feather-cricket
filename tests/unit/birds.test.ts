import { expect, it } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import {
  actions,
  bones,
  config,
  contact,
  flock,
  kits,
  marker,
  Mixer,
  skeleton,
  species,
  validate
} from '../../src/characters/rig'
import { model } from '../../src/characters/model'
import { createMaterial } from '../../src/stadiums/geometry'
import { CharacterRenderer } from '../../src/characters/renderer'
import { cue, motion, uniform } from '../../src/characters/match'
import { QuickMatch, defaults } from '../../src/core/quick/game'
import { play } from '../quickFixture'
it('has 12 distinct shapes and 53 named actions', () => {
  expect(species.length).toBe(12)
  expect(
    new Set(
      species.map((k) => {
        const b = flock[k]
        return [b.head, b.length, b.width, b.leg, b.tail].join()
      })
    ).size
  ).toBe(12)
  expect(new Set(actions).size).toBe(53)
  expect(new Set(species.map((k) => flock[k].profile)).size).toBe(3)
})
it.each(species)('%s retargets every action and supports all kits', (name) => {
  const c = config(name)
  const rig = skeleton(c)
  validate(rig)
  const mixer = new Mixer()
  for (const action of actions) {
    const pose = mixer.update(c, action, contact, 14)
    expect(bones.every((k) => pose[k].every(Number.isFinite))).toBe(true)
  }
  for (const kit of kits) {
    const asset = model(config(name, kit))
    expect(asset.positions.every(Number.isFinite)).toBe(true)
    expect(asset.indices.every((i) => i >= 0 && i < asset.positions.length / 3)).toBe(true)
    expect(asset.parts.some((p) => p.bone === 'bat')).toBe(kit === 'Batting')
  }
  expect(model(c, true).positions.length).toBeLessThan(model(c).positions.length)
})
it('rejects broken mappings and blends from previous pose', () => {
  const c = config('Eagle'),
    r = skeleton(c)
  r.head.parent = 'tail'
  expect(() => validate(r)).toThrow(/head/)
  r.head.parent = 'neck'
  r.bat.parent = 'torso'
  expect(() => validate(r)).toThrow(/attachment/)
  expect(() => skeleton({ ...c, scale: 0 })).toThrow()
  const m = new Mixer()
  const start = m.update(c, 'Idle', 0, 1).wingR[2]
  expect(m.update(c, 'Victory', 0, 0).wingR[2]).toBe(start)
  expect(m.update(c, 'Victory', 0, 14).wingR[2]).toBeGreaterThan(2)
})
it('attaches blade and glove to exact constraints on all profiles and frees independent meshes', () => {
  const engine = new NullEngine(),
    scene = new Scene(engine),
    material = createMaterial(scene)
  for (const name of species) {
    const a = new CharacterRenderer(scene, material, config(name, 'Batting'))
    const b = new CharacterRenderer(scene, material, config(name, 'Batting'))
    a.draw('Straight drive', 60, 16, 60, undefined, [0.2, 0.52, 0.4])
    const centre = Vector3.TransformCoordinates(new Vector3(0, -0.61, 0), a.matrices.bat)
    expect(centre.x).toBeCloseTo(0.2)
    expect(centre.y).toBeCloseTo(0.52)
    expect(centre.z).toBeCloseTo(0.4)
    expect(a.matrices.bat.m[5]).not.toBeCloseTo(1)
    for (const action of ['Catching', 'Ball release', 'Throwing'] as const) {
      b.draw(action, contact, 16, 60, [0.27, 1.2, 0])
      expect(b.matrices.gripR.getTranslation().x).toBeCloseTo(0.27)
      expect(marker(action)).toBeTruthy()
    }
    expect(a.mixer.current).toBe('Straight drive')
    a.dispose()
    b.dispose()
    expect(scene.meshes).toHaveLength(0)
  }
  scene.dispose()
  engine.dispose()
})
it('observes contact ticks and motion without writing match history', () => {
  const g = new QuickMatch({ ...defaults, format: 'Super Over', level: 'Easy' })
  g.toss('bat')
  const seen = new Set<string>()
  for (let n = 0; g.phase !== 'Result' && n < 30000; n++) {
    if (!g.moving) g.next()
    if (g.phase === 'Prepare') g.begin()
    if (!g.batting && g.bowl.state === 'RELEASE_WINDOW' && g.bowl.age === 54) g.release()
    if (g.batting && g.shot?.tick === g.shot?.target && g.shot) g.swing()
    if (g.tick === 0 && g.shot) seen.add(cue(g)!.kind)
    g.step()
    const sample = cue(g)
    if (sample) {
      seen.add(sample.kind)
      if (sample.kind === 'impact') expect(sample.tick).toBe(g.shot!.marker)
      if (sample.kind === 'release') expect(sample.tick).toBe(0)
      if (sample.kind === 'throw' || sample.kind === 'catch')
        expect(g.events.at(-1)?.tick).toBe(sample.tick * 10 + 5)
    }
    for (let i = 0; i < 13; i++) {
      const [state, time] = motion(g, i, n, 0)
      if (state === 'Running') {
        seen.add('run')
        expect(time).toBeGreaterThan(0)
      }
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['run', 'impact', 'release', 'catch', 'throw']))
  expect(g.snapshot).toEqual(play({ level: 'Easy' }).game.snapshot)
  expect(uniform('H-01', 11).kit).toBe('Batting')
})

it('renders each clip across all three profiles with finite transformed vertices', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  const material = createMaterial(scene)
  for (const name of ['Penguin', 'Rooster', 'Flamingo'] as const) {
    for (const kit of kits) {
      const actor = new CharacterRenderer(scene, material, config(name, kit))
      for (const action of actions) {
        actor.draw(action, contact, 15, 60)
        expect(actor.mesh.getVerticesData('position')!.every(Number.isFinite)).toBe(true)
      }
      actor.dispose()
    }
  }
  scene.dispose()
  engine.dispose()
})


it('keeps captain and equipment variants distinct in the bind geometry cache', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const material = createMaterial(scene)
    const player = config('Rooster', 'Batting')
    const bare = new CharacterRenderer(scene, material, player, true)
    const captain = new CharacterRenderer(scene, material, { ...player, captain: true }, true)
    const custom = new CharacterRenderer(scene, material, { ...player, batTint: '#d92545' }, true)
    expect(captain.mesh.getTotalVertices()).toBeGreaterThan(bare.mesh.getTotalVertices())
    expect(custom.mesh.getVerticesData('color')).not.toEqual(bare.mesh.getVerticesData('color'))
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
