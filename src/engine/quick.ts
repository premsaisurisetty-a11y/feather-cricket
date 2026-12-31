import { actions } from '../characters/rig'
import { stride, type Clip } from '../presentation/replay'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Geometry, tau } from '../stadiums/geometry'
import { sphere } from './batting'
import { overhead } from '../core/delivery'
import type { Quality } from '../core/environment'
import type { QuickMatch } from '../core/quick/game'

import { CharacterRenderer } from '../characters/renderer'
import { motion, uniform, local, type Cue, type Uniforms } from '../characters/match'
function ring(color: string, size: number) {
  const g = new Geometry()
  for (let i = 0; i < 40; i++)
    g.band((i * tau) / 40, ((i + 1) * tau) / 40, size, 0.038, size + 0.1, 0.038, color)
  return g
}
export class QuickView {
  private actors: CharacterRenderer[] = []
  animationCount = 0
  private previous = 0
  private review = 0
  private entrance = 0
  cost = 0
  frames = 0
  total = 0
  private readonly indicator
  private readonly target
  private readonly ball
  private readonly all
  constructor(
    private scene: Scene,
    private material: ShaderMaterial
  ) {
    const build = (g: Geometry, id: string) => {
      const m = g.build(scene, id, material)
      m.unfreezeWorldMatrix()
      return m
    }
    this.ball = build(sphere('#ff123c'), 'match-ball')
    this.indicator = build(ring('#e4ff32', 0.75), 'controlled')
    this.target = build(ring('#007ded', 0.39), 'aim')
    this.all = [this.indicator, this.target, this.ball]
  }
  draw(
    g: QuickMatch,
    camera: FreeCamera,
    clock: number,
    cue?: Cue,
    fixedCamera = false,
    trophy = false,
    quality: Quality = 'Standard'
  ) {
    const aiming = (g.options.localVersus || !g.batting) && g.phase === 'Prepare'
    const s = g.shot
    const field = g.field
    const delta = Math.min(16, clock - this.previous)
    this.previous = clock
    this.review = g.moving || g.phase === 'Prepare' ? 0 : this.review + delta
    this.cost = 0
    this.animationCount = 0
    this.entrance += delta
    const ball = cue?.ball ?? s?.ball
    let carried: Vector3 | undefined
    for (let i = 0; i < 13; i++) {
      const p = field.players[i],
        r = g.runners.pair[i - 11]
      const player = p ?? r!
      const x = p?.x ?? (i === 11 ? -0.67 : 1.32),
        z = player.z

      let actor = this.actors[i]
      if (!actor || actor.c.playerId !== player.id) {
        const c = uniform(player.id, i, g)
        actor?.dispose()
        actor = this.actors[i] = new CharacterRenderer(this.scene, this.material, c, i >= 2 && i < 11)
      }
      const lift =
        trophy &&
        g.snapshot.result?.winner === (p ? g.card.fielding : g.card.batting) &&
        (i === 0 || i === 11)
      const [action, t] = lift
        ? ['Trophy lifting' as const, clock % 180]
        : motion(g, i, clock, this.review, this.entrance)
      const m = actor.mesh
      m.position.set(x, 0, z)
      const moving = p ? ['Chase', 'Cover', 'Dive', 'Slide'].includes(p.action) : r?.direction
      const yaw = moving
        ? Math.atan2(p?.dx ?? 0, p?.dz ?? r!.direction)
        : i === 11
          ? 0
          : i === 12
            ? Math.PI
            : Math.atan2(-x, -8.6 - z)
      m.rotation.y = yaw
      const critical = i < 2 || i >= 11 || cue?.i === i || field.holder === i || lift ||
        p?.action === 'Catch' || p?.action === 'Throw' || p?.action === 'Relay' || p?.action === 'Dive'
      if (!actor.poseDue(action, clock, Vector3.DistanceSquared(m.position, camera.position), quality, critical))
        continue
      if (!critical && actor.mixer.current === action && this.scene.frustumPlanes) {
        m.computeWorldMatrix()
        if (!m.isInFrustum(this.scene.frustumPlanes)) continue
      }
      const relative = (b: { x: number; y: number; z: number }) => {
        const point = local(x, z, yaw, b)
        return point.map((v) => v / actor.c.scale) as typeof point
      }
      const held =
        this.review < 22 &&
        ((cue?.i === i && i !== 11) ||
          field.holder === i ||
          p?.action === 'Catch' ||
          ((p?.action === 'Throw' || p?.action === 'Relay') && p.cooldown === 46))
      const target =
        held && ball ? relative(ball) : !i && g.tick === 0 && ball ? relative(ball) : undefined
      const blade =
        i === 11 && cue?.kind === 'impact'
          ? relative(cue.ball)
          : i === 11 &&
              s &&
              !g.runners.active &&
              !g.runners.completed &&
              this.review < 22 &&
              (!field.age || field.age < 12)
            ? relative(s.blade())
            : undefined
      this.animationCount++
      actor.draw(
        cue?.i === i && cue.kind === 'release' ? 'Ball release' : action,
        cue?.i === i ? 60 : t,
        delta,
        clock,
        target,
        blade
      )
      if (!i && !ball)
        carried = Vector3.TransformCoordinates(
          actor.matrices.gripR.getTranslation(),
          m.computeWorldMatrix(true)
        )
      this.cost += actor.elapsedMs
    }
    this.frames++
    this.total += this.cost
    this.indicator.position.set(field.selected.x, 0, field.selected.z)
    this.indicator.setEnabled((g.options.localVersus || !g.batting) && field.age > 0)
    this.target.setEnabled(aiming)
    this.target.position.set(g.bowl.aim.x, 0, g.bowl.aim.z)
    const b = ball ?? carried ?? { x: field.players[0]!.x, y: 2.14, z: field.players[0]!.z }
    this.ball.position.set(b.x, b.y, b.z)
    this.ball.scaling.setAll(field.age ? 2.3 : 1.28)
    camera.fov = 0.87
    if (aiming) {
      camera.fov = overhead.fov
      camera.position.set(0, overhead.height, overhead.centre + overhead.offset)
      camera.setTarget(new Vector3(0, 0, overhead.centre))
      return
    }
    if (fixedCamera) return
    const follow = g.options.localVersus ? Math.min(0.86, field.age / 95) : Math.min(1, field.age / 40)
    const batting = g.options.localVersus || g.batting
    const eye = new Vector3(batting ? 1.4 : 2, batting ? 2.5 : 4, batting ? -15 : 17)
    const focus = new Vector3(0, 0.25, batting ? -4 : -1)
    const scale = Math.min(1, Math.hypot(b.x, b.z) / 45)
    const center = new Vector3(b.x * 0.72, b.y * 0.3, b.z * 0.72)
    camera.position.copyFrom(
      Vector3.Lerp(eye, new Vector3(center.x, 17 + scale * 14, center.z + (batting ? -18 : 18)), follow)
    )
    camera.setTarget(Vector3.Lerp(focus, center, follow))
  }
  drawReplay(
    g: Uniforms,
    camera: FreeCamera,
    clip: Clip,
    frame: number,
    angle: string,
    reduced: boolean,
    aim?: { x: number; z: number } | null,
    selected?: string,
    tick = frame * 5,
    quality: Quality = 'Standard'
  ) {
    this.animationCount = 0
    const index = Math.floor(frame)
    const offset = index * stride,
      next = Math.min(offset + stride, clip.frames.length - stride)
    const fraction = reduced ? 0 : frame - index
    const data = clip.frames
    const position = (i: number) => data[offset + i]! + (data[next + i]! - data[offset + i]!) * fraction
    const x = position(0),
      y = position(1),
      z = position(2)
    this.target.setEnabled(!!aim)
    if (aim) this.target.position.set(aim.x, 0.025, aim.z)
    this.indicator.setEnabled(false)
    this.ball.position.set(x, y, z)
    this.ball.scaling.setAll(2.4)
    for (let i = 0; i < clip.players.length; i++) {
      const id = clip.players[i]!
      let actor = this.actors[i]
      if (actor?.c.playerId !== id) {
        actor?.dispose()
        actor = this.actors[i] = new CharacterRenderer(
          this.scene,
          this.material,
          uniform(id, i, g),
          i >= 2 && i < 11
        )
      }
      const at = 3 + i * 5
      actor.mesh.position.set(position(at), 0, position(at + 1))
      actor.mesh.rotation.y = position(at + 2)
      const action = actions[data[offset + at + 3]!] ?? 'Idle'
      const critical = i < 2 || i >= 11 || id === selected ||
        ['Catching', 'Throwing', 'Diving left', 'Diving right', 'Sliding stop'].includes(action)
      if (actor.poseDue(action, tick, Vector3.DistanceSquared(actor.mesh.position, camera.position), quality, critical)) {
        this.animationCount++
        actor.draw(action, position(at + 4), 3, tick)
      }
      if (id === selected) {
        this.indicator.setEnabled(true)
        this.indicator.position.set(position(at), 0.04, position(at + 1))
      }
    }
    if (aim) {
      camera.position.set(0, overhead.height, overhead.centre + overhead.offset)
      camera.setTarget(new Vector3(0, 0, overhead.centre))
      camera.fov = overhead.fov
      return
    }
    if (angle === 'Stance') return
    if (angle === 'Wide') camera.position.set(12, 46, -33)
    else if (angle === 'Reverse') camera.position.set(-9 + x * 0.32, 8, z + 16)
    else camera.position.set(5 + x * 0.44, Math.min(23, 9 + y * 0.8), z - 16)
    camera.setTarget(
      new Vector3(angle === 'Wide' ? x * 0.35 : x, Math.min(4, y * 0.6), angle === 'Wide' ? z * 0.55 : z)
    )
    camera.fov = 0.92
  }
  dispose() {
    for (const a of this.actors) a.dispose()
    for (const m of this.all) m.dispose()
  }
}
