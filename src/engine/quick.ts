import { flightBlend, TrackingCamera } from './tracking'
import { ease, turn } from '../presentation/motion'
import { actions, contact } from '../characters/rig'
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
  private phase: QuickMatch['phase'] | undefined
  private contactAge = Infinity
  private readonly tracker = new TrackingCamera()
  private readonly holder = new Vector3()
  private readonly origin = new Vector3(0, 1.4, 9)
  private readonly targetPoint = new Vector3()
  private readonly replayEye = new Vector3()
  private readonly replayFocus = new Vector3()
  private readonly rotations = new Float64Array(13)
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
    quality: Quality = 'Standard',
    reduced = false,
    presentation = true
  ) {
    const aiming = (g.options.localVersus || !g.batting) && g.phase === 'Prepare'
    const s = g.shot
    const field = g.field
    const delta = Math.max(0, Math.min(16, clock - this.previous))
    this.previous = clock
    if (g.phase !== this.phase && g.phase === 'Prepare') this.tracker.reset()
    this.phase = g.phase
    this.contactAge = cue?.kind === 'impact' ? 0 : this.contactAge + delta
    this.review = g.moving || g.phase === 'Prepare' ? 0 : this.review + delta
    this.cost = 0
    this.animationCount = 0
    this.entrance += delta
    const ball = cue?.ball ?? s?.ball
    let carrying = false
    for (let i = 0; i < 13; i++) {
      const p = field.players[i],
        r = g.runners.pair[i - 11]
      const player = p ?? r!
      const x = p?.x ?? (i === 11 ? -0.67 : 1.32),
        z = player.z

      let actor = this.actors[i]
      const newActor = !actor || actor.c.playerId !== player.id
      if (newActor) {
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
      if (!actor) continue
      const m = actor.mesh
      m.position.set(x, 0, z)
      const moving = p ? p.action === 'Chase' || p.action === 'Cover' || p.action === 'Dive' || p.action === 'Slide' : r?.direction
      const facing = moving
        ? Math.atan2(p?.dx ?? 0, p?.dz ?? r!.direction)
        : i === 11
          ? 0
          : i === 12
            ? Math.PI
            : Math.atan2(-x, -8.6 - z)
      const previous = this.rotations[i]!
      const exact = newActor || i === 11 && !r?.direction || cue?.i === i
      const yaw = exact ? facing : turn(previous, facing, Math.min(1, delta / 12))
      this.rotations[i] = yaw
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
      const blade = i === 11 && cue?.blade ? relative(cue.blade) :
        i === 11 && s && s.marker >= 0 && s.tick - s.marker < 5 && !g.runners.active ?
          relative(s.blade(s.marker)) : undefined
      this.animationCount++
      actor.draw(
        action,
        cue?.i === i ? 60 : t,
        delta,
        clock,
        target,
        blade,
        i === 11 ? (s?.swing?.hand ?? g.plan.hand) : 1,
        cue?.i === i
      )
      if (!i && !ball) {
        actor.matrices.gripR.getTranslationToRef(this.holder)
        Vector3.TransformCoordinatesToRef(this.holder, m.computeWorldMatrix(true), this.holder)
        carrying = true
      }
      this.cost += actor.elapsedMs
    }
    this.frames++
    this.total += this.cost
    this.indicator.position.set(field.selected.x, 0, field.selected.z)
    this.indicator.setEnabled((g.options.localVersus || !g.batting) && field.age > 0)
    this.target.setEnabled(aiming)
    this.target.position.set(g.bowl.aim.x, 0, g.bowl.aim.z)
    const b = ball ?? (carrying ? this.holder : this.origin.set(field.players[0]!.x, 2.14, field.players[0]!.z))
    this.ball.position.set(b.x, b.y, b.z)
    const flash = reduced || !presentation || quality === 'Low' ? 0 : (1 - ease(this.contactAge / 18)) * 0.3
    this.ball.scaling.setAll((field.age ? 1.8 : 1.28) + flash)
    if (aiming) {
      this.tracker.reset()
      camera.fov = overhead.fov
      camera.position.set(0, overhead.height, overhead.centre + overhead.offset)
      camera.setTarget(this.targetPoint.set(0, 0, overhead.centre))
      return
    }
    if (fixedCamera) {
      this.tracker.reset()
      return
    }

    const batting = g.options.localVersus || g.batting
    const loft = s?.impact === 'Lofted' || s?.impact === 'Edge'
    const follow = reduced ? 0 : flightBlend(field.age, loft)
    const baseX = batting ? 4.15 : 2.4
    const baseZ = batting ? -14.5 : 16.5
    const behind = batting ? -13 : 14
    const centreX = b.x * 0.8
    const centreZ = b.z * 0.8
    let eyeX = baseX + (centreX + 5 - baseX) * follow
    let eyeY = 3 + (9 + (loft ? Math.min(8, b.y) : 0.6)) * follow
    let eyeZ = baseZ + (centreZ + behind - baseZ) * follow
    let lookX = centreX * follow
    let lookY = 0.8 + Math.min(3.8, b.y * 0.8) * follow
    let lookZ = -4 + (centreZ + 4) * follow
    let fov = 0.84 + follow * 0.14
    if (reduced && field.age > 0) {
      eyeX = 9; eyeY = 37; eyeZ = -37
      lookX = 0; lookY = 0.9; lookZ = 3
      fov = 1.13
    } else if (!reduced && presentation && g.last && this.review > 20) {
      const event = g.last.wicket
      const running = event?.kind === 'runOut' || event?.kind === 'stumped'
      if (g.last.boundary || running || g.snapshot.result) {
        const blend = ease((this.review - 20) / 75)
        const end = running ? (b.z < 0 ? -9 : 9) : -8.6
        eyeX += (5.2 - eyeX) * blend
        eyeY += (3.25 - eyeY) * blend
        eyeZ += (end - 5.8 - eyeZ) * blend
        lookX *= 1 - blend
        lookY += (0.9 - lookY) * blend
        lookZ += (end - lookZ) * blend
        fov += (0.84 - fov) * blend
      }
    }
    this.tracker.set(camera, eyeX, eyeY, eyeZ, lookX, lookY, lookZ, fov, delta, reduced)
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
      actor.mesh.rotation.y = turn(data[offset + at + 2]!, data[next + at + 2]!, fraction)
      const action = actions[data[offset + at + 3]!] ?? 'Idle'
      const actionFrame = data[offset + at + 3] === data[next + at + 3] ?
        position(at + 4) : data[offset + at + 4]!
      const critical = i < 2 || i >= 11 || id === selected ||
        ['Catching', 'Throwing', 'Diving left', 'Diving right', 'Sliding stop'].includes(action)
      if (actor.poseDue(action, tick, Vector3.DistanceSquared(actor.mesh.position, camera.position), quality, critical)) {
        this.animationCount++
        const impact = i === 11 && clip.contact && Math.abs(frame - clip.contact.frame) < 0.7 ?
          clip.contact : undefined
        const blade = impact && local(actor.mesh.position.x, actor.mesh.position.z, actor.mesh.rotation.y, impact.blade)
        if (blade) for (let axis = 0; axis < 3; axis++) blade[axis] = blade[axis]! / actor.c.scale
        actor.draw(action, impact ? contact : actionFrame, 3, tick, undefined, blade, impact?.hand, !!impact)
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
    if (angle === 'Stance') {
      camera.position.set(4.15, 3, -14.5)
      camera.setTarget(this.replayFocus.set(0, 0.8, -4))
      camera.fov = 0.84
      return
    }
    if (angle === 'Wide') this.replayEye.set(12, 38, -31)
    else if (angle === 'Reverse') this.replayEye.set(-9 + x * 0.32, 8, z + 16)
    else this.replayEye.set(5 + x * 0.54, Math.min(17, 5.8 + y * 0.9), z - 13)
    camera.position.copyFrom(this.replayEye)
    if (angle === 'Wide' && reduced) this.replayFocus.set(0, 0.8, 0)
    else this.replayFocus.set(angle === 'Wide' ? x * 0.35 : x, Math.min(4, y * 0.6),
      angle === 'Wide' ? z * 0.55 : z)
    camera.setTarget(this.replayFocus)
    camera.fov = 0.92
  }
  dispose() {
    for (const a of this.actors) a.dispose()
    for (const m of this.all) m.dispose()
  }
}
