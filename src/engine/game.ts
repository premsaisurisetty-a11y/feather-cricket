import { type Venue, type Camera } from '../core/venues'
import { type Conditions, type Quality } from '../core/environment'
import { cue, type Cue } from '../characters/match'
import type { Preview } from '../characters/show'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Clock } from '../core/clock'
import { Controls } from '../input/controls'
import { SceneManager } from './scene'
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
  private cue: Cue
  quick: QuickMatch | undefined
  onQuick?: () => void
  showQuick(value?: QuickMatch) {
    this.controls.reset()
    this.quick = value
    this.cue = value?.shot ? cue(value) : undefined
    this.dirty = true
  }
  bowling: Bowling | undefined
  onBowling?: (p: Bowling) => void
  showBowling(p?: Bowling) {
    this.controls.reset()
    this.bowling = p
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
    this.dirty = true
  }
  private readonly clock = new Clock()
  private readonly session = new AbortController()
  private readonly engine: Engine
  private readonly controls: Controls
  private readonly resize: ResizeObserver
  private readonly assets = new AssetManager()
  private current?: SceneManager
  private frames = 0
  private fps = 0
  private lastReport = 0
  private loading?: AbortController
  private dirty = true

  constructor(
    private canvas: HTMLCanvasElement,
    onContextLost: () => void
  ) {
    const { signal } = this.session
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
    if (!gl) throw Error('WebGL2 is unavailable. Enable hardware acceleration or try another browser.')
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
    const scale = Math.min(
      window.devicePixelRatio,
      1.75,
      Math.sqrt(2600000 / (this.canvas.clientWidth * this.canvas.clientHeight))
    )
    this.engine.setSize(
      Math.round(this.canvas.clientWidth * scale),
      Math.round(this.canvas.clientHeight * scale)
    )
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
    if (this.clock.paused || !this.current) return
    const now = performance.now()
    const scene = this.current
    const moving = this.quick?.moving
    this.clock.frame(now, () => {
      if (this.preview) {
        if (this.preview.playing) {
          this.preview.tick++
          this.dirty = true
        }
        return
      }
      if (this.quick) {
        this.dirty = true
        if (this.quick.moving) {
          this.quick.step()
          this.cue ??= cue(this.quick)
        }
        return
      }
      if (this.bowling) {
        if (this.bowling.moving) {
          this.bowling.step()
          this.dirty = true
        }
        return
      }
      if (this.practice) {
        if (!this.waiting && !this.practice.result) {
          this.practice.step()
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
    if (this.dirty) {
      if (this.practice && !this.waiting) this.onPractice?.(this.practice)
      if (this.bowling) this.onBowling?.(this.bowling)
      if (moving) this.onQuick?.()
      scene.render(this.practice, this.bowling, this.quick, this.clock.tick, this.preview, this.cue)
      this.cue = undefined
      if (this.preview) document.getElementById('rigReport')!.textContent = this.preview.diagnostic
      this.dirty = false
      this.frames++
    }
    if (now - this.lastReport >= 500) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastReport))
      this.frames = 0
      this.lastReport = now
    }
  }

  selectVenue(venue: Venue, quality: Quality, conditions?: Conditions) {
    this.current?.setVenue(venue, quality, conditions)
    this.canvas.dataset.weather = conditions?.weather ?? venue.conditions.weather
    this.canvas.dataset.quality = quality
    this.dirty = true
  }
  selectMatchCamera(view: Camera) {
    this.current?.selectCamera(view)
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
      scenes: this.engine.scenes.length,
      assets: this.assets.size,
      meshes: stage?.scene.meshes.length ?? 0,
      materials: stage?.scene.materials.length ?? 0,
      'pose ms': stage?.poseCost.toFixed(3),
      geometries: stage?.scene.getGeometries().length,
      textures: this.engine.getLoadedTexturesCache().length
    }
  }

  dispose() {
    if (this.session.signal.aborted) return
    this.session.abort()
    this.loading?.abort()
    this.engine.stopRenderLoop()
    this.resize.disconnect()
    this.current?.exit()
    this.engine.dispose()
  }
}
