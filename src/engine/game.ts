import { replayAngle } from '../presentation/motion'
import { BenchmarkRun } from '../presentation/benchmark'
import { Recorder, ReplayClock, stride, type Clip } from '../presentation/replay'
import { contactSound, type Sound } from '../presentation/audio'
import { AdaptiveResolution, graphics } from '../presentation/graphics'
import { FrameProfiler, GpuTimer } from '../presentation/profiler'
import { preferred, type Preferences } from '../presentation/preferences'
import { type Venue, type BroadcastCamera } from '../core/venues'
import { type Conditions, type Quality } from '../core/environment'
import { cue, type Cue } from '../characters/match'
import type { Preview } from '../characters/show'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Clock } from '../core/clock'
import { Controls } from '../input/controls'
import { prepareDrillRenderer, SceneManager, type NetworkView } from './scene'
import { AssetManager } from './assets'
import type { View } from '../camera/orbit'

import type { Practice } from '../core/practice'

import type { Bowling } from '../core/bowling'

import type { QuickMatch } from '../core/quick/game'

export class GameEngine {
  preview: Preview | undefined
  showPreview(s?: Preview) {
    this.preview = s
    this.controls.reset()
    this.dirty = true
  }
  private network: ((now: number) => NetworkView | undefined) | undefined
  private networkTick = -1
  private networkAt = -Infinity
  showNetwork(read?: (now: number) => NetworkView | undefined) {
    if (read) this.markMatchIntent()
    this.network = read
    this.networkTick = -1
    this.networkAt = -Infinity
    this.controls.reset()
    this.dirty = true
  }
  private cue: Cue
  quick: QuickMatch | undefined
  onQuick?: () => void
  beforeQuickTick?: () => boolean
  onDelivery?: (result: ReturnType<Recorder['finish']>) => void
  onSound?: (cue: Sound) => void
  onReplayProgress?: (percent: number) => void
  onReplayEnd?: () => void
  recorder: Recorder | undefined
  playback: { clip: Clip; clock: ReplayClock; angle: string; previous?: string } | undefined
  preferences: Preferences = { ...preferred }
  private lastShot: Practice | undefined
  private drillBall: Bowling['ball']
  private readonly practiceBounce = () => this.onSound?.('bounce')
  private readonly practiceContact = () => {
    const shot = this.practice
    if (shot?.swing) this.onSound?.(contactSound(shot.impact, shot.swing.delta))
  }
  private eventsSeen = 0
  private eventDelivery = ''
  private renderUntil = -1
  private uiMs = 0
  private visualMs = 0
  private measuredFrames = 0
  private quality: Quality = 'Standard'
  private scaler = new AdaptiveResolution('Standard')
  private lastActive: number | undefined
  private profiler: FrameProfiler | undefined
  benchmark: BenchmarkRun | undefined
  startupMs: number | undefined
  private matchIntent: number | undefined
  private firstMatchFrame: number | undefined

  markMatchIntent() { this.matchIntent ??= performance.now() }

  exportBenchmark() {
    const diagnostics = this.diagnostics()
    return {
      version: 1,
      preset: this.quality,
      framebuffer: { width: this.engine.getRenderWidth(), height: this.engine.getRenderHeight() },
      viewport: { width: this.canvas.clientWidth, height: this.canvas.clientHeight },
      adaptiveResolution: !!this.preferences.adaptive,
      startupMs: this.startupMs ?? null,
      navigationToMatchMs: this.firstMatchFrame ?? null,
      matchEntryMs: this.firstMatchFrame !== undefined && this.matchIntent !== undefined
        ? this.firstMatchFrame - this.matchIntent : null,
      sampling: this.benchmark?.summary(performance.now()),
      network: this.networkDiagnostics?.() ?? null,
      resources: {
        scenes: diagnostics.scenes, meshes: diagnostics.meshes, geometries: diagnostics.geometries,
        materials: diagnostics.materials, textures: diagnostics.textures, replayBytes: diagnostics['replay bytes'],
        draws: diagnostics.draws ?? 0, triangles: diagnostics.triangles, activeAnimations: diagnostics['active animations']
      }
    }
  }
  private gpu: GpuTimer | undefined
  private readonly gl: WebGL2RenderingContext
  networkDiagnostics: (() => Record<string, string | number>) | undefined

  showDiagnostics(visible: boolean) {
    this.profiler = visible ? this.profiler ?? new FrameProfiler() : undefined
    if (visible) this.gpu ??= new GpuTimer(this.gl)
    else {
      this.gpu?.dispose()
      this.gpu = undefined
    }
  }

  private tuneResolution(now: number, active: boolean, budget: number) {
    if (!this.preferences.adaptive) return
    const previous = this.lastActive
    this.lastActive = active ? now : undefined
    if (!active) this.scaler.reset()
    else if (previous !== undefined && this.scaler.sample(now - previous, now, budget)) this.resizeCanvas()
  }
  setPreferences(value: Preferences) {
    this.preferences = { ...value }
    const qualityChanged = this.quality !== value.quality
    this.setQuality(value.quality)
    if (this.current) {
      this.current.preferences = value
      this.current.setQuality(value.quality)
    }
    if (!qualityChanged) this.resizeCanvas()
    this.dirty = true
  }
  playReplay(clip: Clip) {
    if (!this.quick || this.quick.moving || !this.preferences.presentation) return false
    this.playback = {
      clip,
      clock: new ReplayClock(clip.frames.length / stride),
      angle: replayAngle(clip.kinds, this.preferences.motion)
    }
    this.suspend('replay')
    return true
  }
  stopReplay() {
    if (!this.playback) return
    this.playback = undefined
    this.resume('replay')
    if (this.clock.paused) this.current?.render(undefined, undefined, this.quick, this.clock.tick)
    this.onReplayEnd?.()
  }
  showQuick(value?: QuickMatch) {
    this.controls.reset()
    if (value !== this.quick) {
      this.stopReplay()
      this.recorder = value ? new Recorder(this.preferences.presentation) : undefined
      this.eventDelivery = ''
      this.renderUntil = -1
      this.measuredFrames=this.uiMs=this.visualMs=0
    }
    if (value) this.markMatchIntent()
    this.quick = value
    this.cue = value?.shot ? cue(value) : undefined
    this.dirty = true
  }
  private drills?: Promise<void>
  private warmDrill() {
    this.drills ??= prepareDrillRenderer().then(() => { this.dirty = true }, () => { delete this.drills })
  }
  battingHand: 1 | -1 = 1
  bowling: Bowling | undefined
  onBowling?: (p: Bowling) => void
  showBowling(p?: Bowling) {
    this.controls.reset()
    this.bowling = p
    if (p) this.warmDrill()
    this.dirty = true
  }
  practice: Practice | undefined
  onPractice?: (p: Practice) => void
  get radius() {
    return this.current?.radius ?? 57
  }
  waiting = false
  show(p?: Practice, waiting = false) {
    this.waiting = waiting
    this.controls.reset()
    this.practice = p
    if (p) this.warmDrill()
    this.dirty = true
  }
  private readonly clock = new Clock()
  private readonly session = new AbortController()
  private readonly engine: Engine
  private readonly controls: Controls
  private readonly resize: ResizeObserver
  private current?: SceneManager
  private frames = 0
  private fps = 0
  private lastReport = 0
  private loading?: AbortController
  private dirty = true

  constructor(
    private canvas: HTMLCanvasElement,
    onContextLost: () => void,
    private readonly assets = new AssetManager()
  ) {
    const { signal } = this.session
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
    if (!gl) throw Error('WebGL2 is unavailable. Enable hardware acceleration or try another browser.')
    this.gl = gl
    this.engine = new Engine(gl, true, { doNotHandleContextLost: true, audioEngine: false })
    this.controls = new Controls(canvas, signal)
    this.resize = new ResizeObserver(() => this.resizeCanvas())
    this.resize.observe(canvas)
    this.resizeCanvas()
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault()
        this.suspend('context')
        onContextLost()
      },
      { signal }
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.suspend('hidden')
        else this.resume('hidden')
      },
      { signal }
    )
    if (document.hidden) this.suspend('hidden')
  }

  private resizeCanvas() {
    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return
    const preset = graphics[this.quality]
    const scale = Math.min(window.devicePixelRatio, preset.dpr, Math.sqrt(preset.pixels / (clientWidth * clientHeight)))
    const factor = this.preferences.adaptive ? this.scaler.scale : preset.scale
    const width = Math.round(clientWidth * scale * factor)
    const height = Math.round(clientHeight * scale * factor)
    this.canvas.dataset.renderScale = factor.toFixed(2)
    this.canvas.dataset.quality = this.quality
    if (width === this.engine.getRenderWidth() && height === this.engine.getRenderHeight()) return
    this.engine.setSize(width, height)
    this.dirty = true
    if (this.clock.paused)
      this.current?.render(this.practice, this.bowling, this.quick, this.clock.tick, this.preview)
  }

  async boot() {
    this.loading?.abort()
    this.engine.stopRenderLoop()
    this.current?.exit()
    this.controls.reset()
    const controller = new AbortController()
    this.loading = controller
    const next = new SceneManager(this.engine, this.assets)
    next.preferences = this.preferences
    this.current = next
    try {
      const name = await next.enter(controller.signal)
      controller.signal.throwIfAborted()
      this.engine.runRenderLoop(this.frame)
      return name
    } catch (error) {
      if (!controller.signal.aborted) {
        controller.abort()
        next.exit()
        delete this.current
      }
      throw error
    }
  }

  private readonly frame = () => {
    if (!this.current) return
    const now = performance.now()
    const playback = this.playback
    const capturing = !!this.benchmark?.running
    if (playback && this.quick) {
      if (document.hidden) return
      const complete = playback.clock.step(now)
      const pose = `${playback.clock.position}:${playback.angle}`
      if (playback.previous === pose && !this.dirty) return
      playback.previous = pose
      this.dirty = false
      const began = capturing ? performance.now() : 0
      this.current.render(undefined, undefined, this.quick, this.clock.tick, undefined, undefined, {
        clip: playback.clip,
        position: playback.clock.position,
        angle: playback.angle,
        reduced: this.preferences.motion
      })
      if (capturing) this.benchmark?.sample(now, true, 0, 0, performance.now() - began)
      this.onReplayProgress?.((100 * playback.clock.position) / Math.max(1, playback.clock.length - 1))
      if (complete) this.stopReplay()
      return
    }
    if (this.clock.paused) return
    if (this.network) {
      if (now - this.networkAt < 1000 / 30 && !this.dirty) return
      this.networkAt = now
      const view = this.network(now)
      this.tuneResolution(now, !!view, 1000 / 30)
      if (view || this.dirty || this.networkTick !== -1) {
        this.networkTick = view?.tick ?? -1
        const began = this.profiler || capturing ? performance.now() : 0
        if (!capturing) this.gpu?.begin()
        this.current.render(undefined, undefined, undefined, this.networkTick,
          undefined, undefined, undefined, view)
        if (!capturing) this.gpu?.end()
        this.profiler?.record(now, 0, performance.now() - began)
        if (view) this.firstMatchFrame ??= performance.now()
        if (capturing) this.benchmark?.sample(now, !!view, 0, 0, performance.now() - began)
        this.dirty = false
      }
      return
    }
    const scene = this.current
    const moving = this.quick?.moving
    const animationActive = !!(moving || this.preview?.playing || this.bowling?.moving ||
      (this.practice && !this.practice.result && !this.waiting))
    this.tuneResolution(now, animationActive, this.quality === 'Low' ? 1000 / 30 : 1000 / 60)
    const tickStart = this.profiler || capturing ? performance.now() : 0
    const priorTick = this.clock.tick
    this.clock.frame(now, () => {
      if (this.preview) {
        if (this.preview.playing) {
          this.preview.tick++
          this.dirty = true
        }
        return
      }
      if (this.quick) {
        const game = this.quick
        if (this.beforeQuickTick?.() === false) return
        if (game.moving) {
          this.dirty = true
          if (game.context.deliveryId !== this.eventDelivery) {
            this.eventDelivery = game.context.deliveryId
            this.eventsSeen = 0
            this.recorder?.begin(game)
          }
          game.step()
          this.cue ??= cue(game)
          if (game.shot && game.shot !== this.lastShot) this.onSound?.('release')
          this.lastShot = game.shot
          this.recorder?.observe(game, this.clock.tick)
          while (this.eventsSeen < game.events.length) {
            const event = game.events[this.eventsSeen++]!
            if (event.kind === 'bat' && game.shot?.swing)
              this.onSound?.(contactSound(game.shot.impact, game.shot.swing.delta))
            else if (event.kind === 'catch' && event.controlled && event.fair) this.onSound?.('catch')
            else if (event.kind === 'ground' && Math.abs(game.shot?.ball.vy ?? 0) > 1)
              this.onSound?.('bounce')
            else if (event.kind === 'break') this.onSound?.(event.by === 'ball' ? 'stumps' : 'runout')
          }
          if (!game.moving && this.recorder) {
            const result = this.recorder.finish(game, this.clock.tick)
            this.onDelivery?.(result)
            this.renderUntil =
              this.clock.tick + (this.preferences.motion || !this.preferences.presentation ? 0 : 110)
          }
        } else if (this.clock.tick < this.renderUntil) this.dirty = true
        return
      }
      if (this.bowling) {
        if (this.bowling.moving) {
          const before = this.bowling.landing
          const marks = this.bowling.wicket
          this.bowling.step()
          const delivery = this.bowling.ball
          if (delivery && delivery !== this.drillBall) this.onSound?.('release')
          if (!before && this.bowling.landing) this.onSound?.('bounce')
          if (!marks && this.bowling.wicket) this.onSound?.('stumps')
          this.drillBall = delivery
          this.dirty = true
        }
        return
      }
      if (this.practice) {
        if (!this.waiting && !this.practice.result) {
          this.practice.step(this.practiceBounce, this.practiceContact)
          if (this.practice.result.endsWith('Stumps')) this.onSound?.('stumps')
          else if (this.practice.result === 'Four') this.onSound?.('four')
          else if (this.practice.result === 'Six') this.onSound?.('six')
          this.dirty = true
        }
        return
      }
      const input = this.controls.sample()
      if (input.horizontal || input.vertical || input.zoom) {
        scene.orbit.move(input)
        this.dirty = true
      }
    })
    const simWall = this.profiler || capturing ? performance.now() - tickStart : 0
    if (this.dirty) {
      if (this.practice && !this.waiting) this.onPractice?.(this.practice)
      if (this.bowling) this.onBowling?.(this.bowling)
      const measuring = moving && !!this.profiler
      const beforeUI = measuring ? performance.now() : 0
      if (moving || this.quick?.options.localVersus) this.onQuick?.()
      const hudCost = measuring ? performance.now() - beforeUI : 0
      const beforeScene = this.profiler || capturing ? performance.now() : 0
      if (!capturing) this.gpu?.begin()
      scene.render(this.practice, this.bowling, this.quick, this.clock.tick, this.preview, this.cue, undefined, undefined, this.battingHand)
      if (!capturing) this.gpu?.end()
      if (this.quick) this.firstMatchFrame ??= performance.now()
      if (capturing) this.benchmark?.sample(now, animationActive, simWall, this.clock.tick - priorTick,
        performance.now() - beforeScene)
      if (this.profiler) this.profiler.record(now, simWall / Math.max(1, this.clock.tick - priorTick),
        performance.now() - beforeScene, animationActive)
      if (measuring) {
        const n=++this.measuredFrames
        this.uiMs+=(hudCost-this.uiMs)/n
        this.visualMs+=(performance.now()-beforeScene-this.visualMs)/n
      }
      this.cue = undefined
      if (this.preview) document.getElementById('rigReport')!.textContent = this.preview.diagnostic
      this.dirty = scene.cameraMoving
      this.frames++
    }
    if (capturing && !animationActive) this.benchmark?.sample(now, false, 0, 0, 0)
    if (now - this.lastReport >= 500) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastReport))
      this.frames = 0
      this.lastReport = now
    }
  }

  private setQuality(quality: Quality) {
    if (quality === this.quality) return
    this.quality = quality
    this.scaler = new AdaptiveResolution(quality)
    this.lastActive = undefined
    this.resizeCanvas()
  }

  selectVenue(venue: Venue, quality: Quality, conditions?: Conditions) {
    this.current?.setVenue(venue, quality, conditions)
    this.setQuality(quality)
    this.canvas.dataset.weather = conditions?.weather ?? venue.conditions.weather
    this.canvas.dataset.quality = quality
    this.dirty = true
  }
  requestFrame() { this.dirty = true }

  selectMatchCamera(view: BroadcastCamera) {
    this.current?.selectCamera(view)
    this.renderUntil = this.clock.tick + (this.preferences.motion ? 1 : 60)
    this.dirty = true
  }

  select(view?: View) {
    const orbit = this.current?.orbit
    this.controls.reset()
    if (orbit) orbit.select(view ?? orbit.view)
    this.dirty = true
  }

  zoom(amount: number) {
    this.current?.orbit.move({ horizontal: 0, vertical: 0, zoom: amount })
    this.dirty = true
  }

  suspend(reason: string) {
    this.lastActive = undefined
    this.scaler.reset()
    this.benchmark?.sample(performance.now(), false, 0, 0, 0)
    this.clock.suspend(reason)
    this.quick?.pause(true)
    if (this.bowling) this.bowling.paused = true
    this.controls.reset()
  }

  resume(reason: string) {
    this.controls.reset()
    this.clock.resume(reason)
    this.quick?.pause(this.clock.paused)
    if (this.bowling) this.bowling.paused = this.clock.paused
    this.dirty = true
    this.lastReport = performance.now()
    this.frames = 0
  }

  diagnostics() {
    const stage = this.current
    const stats = this.profiler?.summary()
    return {
      renderer: 'WebGL ' + this.engine.webGLVersion,
      resolution: this.engine.getRenderWidth() + ' × ' + this.engine.getRenderHeight(),
      'draws/sec': this.fps,
      tick: this.clock.tick,
      paused: this.clock.paused,
      view: stage?.orbit.view,
      angle: stage?.orbit.pose.angle.toFixed(3),
      distance: stage?.orbit.pose.radius.toFixed(2),
      draws: stage?.draws,
      'HUD ms': this.uiMs.toFixed(3),
      'scene ms': this.visualMs.toFixed(3),
      triangles: Math.floor((stage?.scene.getActiveIndices() ?? 0) / 3),
      'active animations': stage?.animations ?? 0,
      ...(stats ? { 'draw FPS': stats.fps, 'frame p50/95/99 ms': stats.times, 'frame graph': stats.graph,
        'CPU tick ms': this.profiler!.simulation.toFixed(3), 'CPU render ms': this.profiler!.render.toFixed(3), 'GPU render ms': this.gpu?.ms?.toFixed(3) ?? 'Unavailable' } : {}),
      ...this.networkDiagnostics?.(),
      scenes: this.engine.scenes.length,
      assets: this.assets.size,
      meshes: stage?.scene.meshes.length ?? 0,
      materials: stage?.scene.materials.length ?? 0,
      'pose ms': stage?.poseCost.toFixed(3),
      geometries: stage?.scene.getGeometries().length,
      textures: this.engine.getLoadedTexturesCache().length,
      'replay bytes': this.recorder?.bytes ?? 0
    }
  }

  dispose() {
    if (this.session.signal.aborted) return
    this.session.abort()
    this.loading?.abort()
    this.engine.stopRenderLoop()
    this.resize.disconnect()
    this.current?.exit()
    this.gpu?.dispose()
    this.engine.dispose()
  }
}
