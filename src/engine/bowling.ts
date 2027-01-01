import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Geometry, tau } from '../stadiums/geometry'
import { sphere } from './batting'
import { runTicks, type Bowling } from '../core/bowling'
import { overhead, handX } from '../core/delivery'

function ring(colour: string, r: number) {
  const g = new Geometry()
  for (let i = 0; i < 48; i++)
    g.band((i * tau) / 48, ((i + 1) * tau) / 48, r, 0.04, r + 0.065, 0.04, colour)
  return g
}
function smooth(t: number) {
  return t * t * (3 - 2 * t)
}
export class BowlingView {
  private readonly intended
  private readonly actual
  private readonly dots
  private readonly trail: Vector3[] = []
  private readonly arm
  private readonly meshes
  constructor(scene: Scene, material: ShaderMaterial) {
    const build = (geometry: Geometry, name: string) => {
      const mesh = geometry.build(scene, name, material)
      mesh.unfreezeWorldMatrix()
      return mesh
    }
    this.intended = build(ring('#0076f2', 0.34), 'target')
    this.actual = build(ring('#ef2446', 0.16), 'bounce')
    const g = new Geometry()
    g.box(0, -0.42, 0, 0.13, 0.82, 0.14, '#0956ba')
    g.box(0, -0.1, 0, 0.15, 0.12, 0.16, '#cbff39')
    this.arm = build(g, 'release-arm')
    this.dots = Array.from({ length: 24 }, (_, i) =>
      build(sphere(i ? '#fffbd2' : '#ed1835'), 'flight-' + i)
    )
    this.meshes = [this.arm, this.intended, this.actual, ...this.dots]
  }
  draw(p: Bowling, camera: FreeCamera, actor = false) {
    const { centre, height, offset, fov } = overhead
    const { state, age, ball, landing } = p
    const top = new Vector3(0, height, centre + offset),
      down = new Vector3(0, 0, centre)
    const behind = new Vector3(0, 3.2, 14),
      look = new Vector3(0, 1, -3)
    let eye = top,
      focus = down
    const preview = p.aiming || state === 'POWER_SELECTION'
    const run = state === 'RUN_UP' ? smooth(age / runTicks) : 1
    if (!preview && !ball) {
      eye = Vector3.Lerp(top, behind, run)
      focus = Vector3.Lerp(down, look, run)
    }
    if (ball) {
      const follow = state === 'BALL_RELEASED' ? 0 : smooth(Math.min(1, Math.max(0, (9 - ball.z) / 12)))
      eye = Vector3.Lerp(behind, new Vector3(ball.x, 3.25, ball.z + 6), follow)
      focus = Vector3.Lerp(look, new Vector3(ball.x, 0.6, ball.z - 1), follow)
      const back = state === 'FEEDBACK' ? smooth(age / 54) : state === 'READY_FOR_NEXT_DELIVERY' ? 1 : 0
      eye = Vector3.Lerp(eye, top, back)
      focus = Vector3.Lerp(focus, down, back)
    }
    camera.position.copyFrom(eye)
    camera.setTarget(focus)
    camera.fov = fov
    this.intended.position.set(p.aim.x, 0, p.aim.z)
    this.actual.setEnabled(!!landing)
    if (landing) {
      this.actual.position.set(landing.x, 0.01, landing.z)
      this.actual.scaling.setAll(
        state === 'BALL_IN_FLIGHT' ? 1 + Math.max(0, 1 - (age - p.bounceTick) / 25) : 1
      )
    }
    const release = p.bowler.release
    this.arm.setEnabled(!actor && !preview && !ball)
    this.arm.position.set(handX(p.delivery, p.bowler), release.y, release.z + 3 * (1 - run))
    for (const mesh of this.dots) mesh.setEnabled(false)
    if (!ball) this.trail.length = 0
    const points = preview && p.assistance ? p.preview() : []
    if (ball) {
      const pos = new Vector3(ball.x, ball.y, ball.z)
      if (!pos.equals(this.trail[0] ?? Vector3.Zero())) this.trail.unshift(pos)
      this.trail.length = Math.min(10, this.trail.length)
      points.push(...this.trail)
    } else if (!preview) points.push(this.arm.position)
    points.forEach((point, i) => {
      const mesh = this.dots[i]
      if (!mesh) return
      mesh.setEnabled(true)
      mesh.position.set(point.x, point.y, point.z)
      mesh.scaling.setAll(preview ? 0.66 : i ? (10 - i) * 0.073 : p.wicket ? 1.85 : 1.25)
    })
  }
  dispose() {
    for (const mesh of this.meshes) mesh.dispose()
  }
}
