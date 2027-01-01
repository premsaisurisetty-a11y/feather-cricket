import { ease, turn } from '../presentation/motion'
import type { DrillActors } from './drillActors'
import { graphics } from '../presentation/graphics'
import type { Clip } from '../presentation/replay'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { flagship, type Venue, type BroadcastCamera } from '../core/venues'
import { axes, type Conditions, type Quality } from '../core/environment'
import { venueStands, venueLandscape, fixtures } from '../stadiums/venues'
import type { Cue } from '../characters/match'
import type { Studio, Preview } from '../characters/show'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Engine } from '@babylonjs/core/Engines/engine'
import { createMaterial } from '../stadiums/geometry'
import { pitch, wickets, outfield } from '../stadiums/pitch'
import { landscape, arena } from '../stadiums/arena'
import { Orbit } from '../camera/orbit'
import type { AssetManager, Ground } from './assets'

import { BattingView } from './batting'
import type { Practice } from '../core/practice'

import { BowlingView } from './bowling'
import type { Bowling } from '../core/bowling'

import type { QuickMatch } from '../core/quick/game'
import type { QuickView } from './quick'

let drillRenderer: typeof DrillActors | undefined
export async function prepareDrillRenderer() {
  drillRenderer ??= (await import('./drillActors')).DrillActors
}

let matchRenderer: typeof QuickView | undefined
let studioRenderer: typeof Studio | undefined

export async function prepareMatchRenderer() {
  matchRenderer ??= (await import('./quick')).QuickView
}
export async function prepareStudioRenderer() {
  studioRenderer ??= (await import('../characters/show')).Studio
}

export interface NetworkView {
  clip: Clip
  position: number
  angle: string
  kit: import('../characters/match').Uniforms
  side: string
  runs: number
  tick: number
  colors: [string, string]
  aim?: { x: number; z: number } | null
  selected?: string
}
function cameraAnchors(venue: Venue) {
  return {
    'Behind wicket': { angle: 0.17, elevation: 0.21, radius: 5.8, target: -7.4, height: 1 },
    'Ball follow': venue.cameras.Pitch,
    Player: { angle: 0.58, elevation: 0.17, radius: 5.7, target: -8.6, height: 1 },
    Celebration: { angle: 2.8, elevation: 0.22, radius: 16, target: -5, height: 1.2 },
    Trophy: { angle: 2.97, elevation: 0.19, radius: 9, target: 0, height: 1.3 },
    ...venue.cameras
  }
}
export class SceneManager {
  private studio?: Studio
  private drillActors?: DrillActors
  draws = 0
  get animations() { return this.quick?.animationCount ?? Number(!!this.studio?.actor) }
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
  private ground?: Ground
  private lastConditions?: Conditions
  private scenery: Mesh[] = []
  private venue = flagship
  private battleCamera = cameraAnchors(this.venue)
  private readonly focus = new Vector3()
  private quality: Quality = 'Standard'
  private cameraView: BroadcastCamera = 'Pitch'
  preferences = { motion: false, shake: false, presentation: true }
  private readonly priorEye = new Vector3()
  private readonly priorRotation = new Vector3()
  private priorFov = 0
  private transition = false
  private cameraBlend = 0
  private crowdUntil = -1
  private lastCheer: unknown
  private homeTint = ''
  private awayTint = ''
  private runs = -1
  get cameraMoving() { return this.transition }
  selectCamera(view: BroadcastCamera) {
    if (view !== this.cameraView && !this.preferences.motion) {
      this.priorEye.copyFrom(this.camera.position)
      this.priorRotation.copyFrom(this.camera.rotation)
      this.priorFov = this.camera.fov
      this.transition = true
      this.cameraBlend = 0
    }
    this.cameraView = view
  }
  setVenue(venue: Venue, quality: Quality, conditions: Conditions = venue.conditions) {
    if (!this.ground) return
    this.lastConditions = conditions
    if (!this.scenery.length || venue !== this.venue || quality !== this.quality) {
      const ground = this.ground
      const classicGeometry = venue === flagship && quality === 'Standard'
      const groups = {
        sky: classicGeometry ? landscape() : venueLandscape(venue, quality),
        field: outfield(ground, venue),
        stadium: fixtures(venue, classicGeometry ? arena(ground) : venueStands(venue, quality)),
        pitch: pitch(venue.colors.pitch),
        wickets: wickets()
      }
      const replacement: Mesh[] = []
      try {
        for (const [name, geometry] of Object.entries(groups)) {
          const mesh = geometry.build(this.scene, name, this.material)
          // Background uses the depth from opaque foreground draws.
          if (name === 'sky') mesh.renderingGroupId = 1
          replacement.push(mesh)
        }
      } catch (error) {
        replacement.forEach((mesh) => mesh.dispose())
        throw error
      }
      this.scenery.forEach((mesh) => mesh.dispose())
      this.scenery = replacement
      this.venue = venue
      this.battleCamera = cameraAnchors(venue)
      this.quality = quality
    }
    this.cameraView = 'Pitch'
    this.material.setFloat('grainQuality', graphics[quality].grain)
    const obscured = ['Cloudy', 'Overcast', 'Light rain', 'Hazy'].includes(conditions.weather)
    const sky = Color3.FromHexString(venue.colors.sky)
    const horizon = Color3.FromHexString(venue.colors.horizon)
    this.material.setColor3('skyTop', obscured ? Color3.Lerp(sky, horizon, 0.33) : sky)
    this.material.setColor3('horizon', horizon)
    this.material.setFloat(
      'stadiumLight',
      venue.time === 'Night' ? 0.84 : venue.time === 'Evening' ? 0.94 : 1
    )
  }
  setQuality(quality: Quality) {
    if (this.quality !== quality) {
      const view = this.cameraView
      this.setVenue(this.venue, quality, this.lastConditions)
      this.cameraView = view
    }
  }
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
    this.scene.setRenderingAutoClearDepthStencil(1, false)
    this.camera = new FreeCamera('broadcast', new Vector3(0, 2, -15), this.scene)
    this.camera.inputs.clear()
    this.camera.minZ = 0.03
    this.camera.maxZ = 500
    this.material = createMaterial(this.scene)
  }

  async enter(signal: AbortSignal) {
    const { ground, release } = await this.assets.acquire('feather-arena', signal)
    signal.throwIfAborted()
    this.radius = axes(flagship.boundary).x
    this.release = release
    this.ground = { ...ground, radius: this.radius }
    this.setVenue(flagship, 'Standard')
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
    cue?: Cue,
    playback?: { clip: Clip; position: number; angle: string; reduced: boolean },
    network?: NetworkView,
    hand: 1 | -1 = 1
  ) {
    const anchor =
      (game && this.cameraView !== 'Pitch') ||
      (!game && !practice && !drill && !preview && this.cameraView !== 'Pitch')
        ? this.battleCamera[this.cameraView]
        : this.orbit.pose
    const view =
      !game && this.cameraView === 'Aerial'
        ? { ...anchor, angle: -0.63, elevation: 0.32, radius: 56, height: 1 }
        : anchor
    const { angle, elevation, radius, target, height } = view
    const distance = Math.cos(elevation) * radius
    this.camera.position.set(
      Math.sin(angle) * distance,
      height + Math.sin(elevation) * radius,
      target - Math.cos(angle) * distance
    )
    this.camera.setTarget(this.focus.set(0, height, target))
    const engine = this.scene.getEngine()
    this.camera.fov = Math.min(
      1.35,
      Math.max(0.8, 2 * Math.atan((0.63 * engine.getRenderHeight()) / engine.getRenderWidth()))
    )
    if (drillRenderer && (practice || drill)) {
      this.drillActors ??= new drillRenderer(this.scene, this.material)
      if (practice) this.drillActors.batting(practice, clock, hand)
      else if (drill) this.drillActors.bowling(drill, clock)
    } else if (this.drillActors) {
      this.drillActors.dispose()
      delete this.drillActors
    }
    if (practice) {
      this.batting ??= new BattingView(this.scene, this.material)
      this.batting.draw(practice, this.camera, !!this.drillActors, this.preferences.motion, this.quality)
    } else if (this.batting) {
      this.batting.dispose()
      delete this.batting
    }
    if (drill) {
      this.bowling ??= new BowlingView(this.scene, this.material)
      this.bowling.draw(drill, this.camera, !!this.drillActors)
    } else if (this.bowling) {
      this.bowling.dispose()
      delete this.bowling
    }
    const side = network ? 'online/' + network.side : game?.snapshot.innings.at(-1)?.batting
    if (this.quick && this.side !== side) {
      this.quick.dispose()
      delete this.quick
    }
    if (network && side && matchRenderer) {
      this.side = side
      this.quick ??= new matchRenderer(this.scene, this.material)
      this.quick.drawReplay(network.kit, this.camera, network.clip, network.position, network.angle,
        this.preferences.motion, network.aim, network.selected, network.tick, this.quality)
    } else if (game && side && matchRenderer) {
      this.side = side
      this.quick ??= new matchRenderer(this.scene, this.material)
      if (playback)
        this.quick.drawReplay(
          game,
          this.camera,
          playback.clip,
          playback.position,
          playback.angle,
          playback.reduced, undefined, undefined, playback.position * 5, this.quality
        )
      else
        this.quick.draw(
          game,
          this.camera,
          clock,
          cue,
          this.cameraView !== 'Pitch' && this.cameraView !== 'Ball follow',
          this.cameraView === 'Trophy',
          this.quality,
          this.preferences.motion,
          this.preferences.presentation
        )
    }
    if (this.transition) {
      if ((game?.phase === 'Prepare' && !game.batting) || this.preferences.motion || playback)
        this.transition = false
      else {
        this.cameraBlend = Math.min(1, this.cameraBlend + 0.17)
        const blend = ease(this.cameraBlend)
        Vector3.LerpToRef(this.priorEye, this.camera.position, blend, this.camera.position)
        this.camera.rotation.x = turn(this.priorRotation.x, this.camera.rotation.x, blend)
        this.camera.rotation.y = turn(this.priorRotation.y, this.camera.rotation.y, blend)
        this.camera.fov = this.priorFov + (this.camera.fov - this.priorFov) * blend
        if (this.cameraBlend === 1) this.transition = false
      }
    }
    if (cue?.kind === 'impact' && this.preferences.shake && !this.preferences.motion && !playback)
      this.camera.position.x += 0.035
    if (preview && studioRenderer) {
      this.studio ??= new studioRenderer()
      try {
        this.studio.draw(this.scene, this.material, this.camera, preview, clock)
      } catch (e) {
        preview.diagnostic = String(e)
      }
    } else if (this.studio) {
      this.studio.dispose()
      delete this.studio
    }
    if (game?.last && game.last !== this.lastCheer && (game.last.wicket || game.last.boundary))
      this.crowdUntil = clock + 140
    this.lastCheer = game?.last
    this.material.setFloat('sceneTick', clock)
    this.material.setFloat(
      'crowdLift',
      this.quality === 'Low' || this.preferences.motion || !this.preferences.presentation
        ? 0
        : clock < this.crowdUntil
          ? 0.25
          : 0.04
    )
    const runs = network?.runs ?? game?.card.score ?? 0
    if (runs !== this.runs) {
      this.runs = runs
      this.material.setFloat('runs', runs)
    }
    const home=network?.colors[0]??game?.kits[game.options.team]?.shirt??this.venue.colors.trim
    const away=network?.colors[1]??game?.kits[game.opponent]?.shirt??this.venue.colors.structure
    if(home!==this.homeTint){
      this.homeTint=home
      this.material.setColor3('homeTint',Color3.FromHexString(home))
    }
    if(away!==this.awayTint){
      this.awayTint=away
      this.material.setColor3('awayTint',Color3.FromHexString(away))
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
