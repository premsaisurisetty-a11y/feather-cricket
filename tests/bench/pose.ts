import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Scene } from '@babylonjs/core/scene'
import { CharacterRenderer } from '../../src/characters/renderer'
import { config, species } from '../../src/characters/rig'
import { createMaterial } from '../../src/stadiums/geometry'

const engine = new NullEngine()
const scene = new Scene(engine)
try {
  const material = createMaterial(scene)
  const start = performance.now()
  const cast = species.map((name, index) => new CharacterRenderer(
    scene, material, config(name, index % 2 ? 'Batting' : 'Training'), index >= 5))
  const constructionMs = performance.now() - start
  const run = (frames: number) => {
    const begin = performance.now()
    for (let t = 0; t < frames; t++) {
      for (const actor of cast) actor.draw('Straight drive', t, 2, t)
    }
    return (performance.now() - begin) * 1000 / (frames * cast.length)
  }
  run(120)
  console.log(JSON.stringify({ constructionMs, actors: cast.length, framesPerTrial: 180,
    cpuUsPerActorPose: Array.from({ length: 5 }, () => run(180)) }))
} finally {
  scene.dispose()
  engine.dispose()
}
