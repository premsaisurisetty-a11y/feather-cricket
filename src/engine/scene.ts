import type { Cue } from '../characters/match'
import { Studio, type Preview } from '../characters/show'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Engine } from '@babylonjs/core/Engines/engine'
import { createMaterial } from '../stadiums/geometry'
import { pitch, wickets, outfield } from '../stadiums/pitch'
import { landscape, arena } from '../stadiums/arena'
import { Orbit } from '../camera/orbit'
import type { AssetManager } from './assets'

import { BattingView } from './batting'
import type { Practice } from '../core/practice'

import { BowlingView } from './bowling'
import type { Bowling } from '../core/bowling'

import type { QuickMatch } from '../core/quick/game'
import { QuickView } from './quick'
export class SceneManager {
  private studio?: Studio
  draws = 0
  get poseCost() {
    return (
      (this.quick ? this.quick.total / this.quick.frames : undefined) ??
      this.studio?.actor?.elapsedMs ??
      0
    )
  }
  private quick?: QuickView
  private side = ''
  private bowling?: BowlingView
  private batting?: BattingView
  radius = 57
  readonly orbit = new Orbit()
  readonly scene: Scene
  private readonly camera: FreeCamera
  private readonly material
  private release?: () => void

  constructor(
    engine: Engine,
    private assets: AssetManager
  ) {
    this.scene = new Scene(engine)
    this.camera = new FreeCamera('broadcast', new Vector3(0, 2, -15), this.scene)
    this.camera.inputs.clear()
    this.camera.minZ = 0.03
    this.camera.maxZ = 500
    this.material = createMaterial(this.scene)
  }

  async enter(signal: AbortSignal) {
    const { ground, release } = await this.assets.acquire('feather-arena', signal)
    signal.throwIfAborted()
    this.radius = ground.radius
    this.release = release
    const scenery = {
      sky: landscape(),
      field: outfield(ground),
      stadium: arena(ground),
      pitch: pitch(),
      wickets: wickets()
    }
    for (const [name, geometry] of Object.entries(scenery)) {
      geometry.build(this.scene, name, this.material)
    }
    // Parallel shader compilation may span several frames on WebKit.
    const deadline = performance.now() + 10000
    while (!this.scene.isReady()) {
      signal.throwIfAborted()
      if (performance.now() >= deadline) throw Error('Stadium shaders unavailable')
      await new Promise((resolve) => setTimeout(resolve, 16))
    }
    signal.throwIfAborted()
    this.render()
    return ground.name
  }

  render(
    practice?: Practice,
    drill?: Bowling,
    game?: QuickMatch,
    clock = 0,
    preview?: Preview,
    cue?: Cue
  ) {
    const { angle, elevation, radius, target, height } = this.orbit.pose
    const distance = Math.cos(elevation) * radius
    this.camera.position.set(
      Math.sin(angle) * distance,
      height + Math.sin(elevation) * radius,
      target - Math.cos(angle) * distance
    )
    this.camera.setTarget(new Vector3(0, height, target))
    const engine = this.scene.getEngine()
    this.camera.fov = Math.min(
      1.35,
      Math.max(0.8, 2 * Math.atan((0.63 * engine.getRenderHeight()) / engine.getRenderWidth()))
    )
    if (practice) {
      this.batting ??= new BattingView(this.scene, this.material)
      this.batting.draw(practice, this.camera)
    } else if (this.batting) {
      this.batting.dispose()
      delete this.batting
    }
    if (drill) {
      this.bowling ??= new BowlingView(this.scene, this.material)
      this.bowling.draw(drill, this.camera)
    } else if (this.bowling) {
      this.bowling.dispose()
      delete this.bowling
    }
    const side = game?.snapshot.innings.at(-1)?.batting
    if (this.quick && this.side !== side) {
      this.quick.dispose()
      delete this.quick
    }
    if (game && side) {
      this.side = side
      this.quick ??= new QuickView(this.scene, this.material)
      this.quick.draw(game, this.camera, clock, cue)
    }
    if (preview) {
      this.studio ??= new Studio()
      try {
        this.studio.draw(this.scene, this.material, this.camera, preview, clock)
      } catch (e) {
        preview.diagnostic = String(e)
      }
    } else if (this.studio) {
      this.studio.dispose()
      delete this.studio
    }
    this.material.setVector3('eye', this.camera.position)
    const before = engine._drawCalls.current
    this.scene.render()
    this.draws = engine._drawCalls.current - before
  }

  exit() {
    this.scene.dispose()
    this.release?.()
  }
}
