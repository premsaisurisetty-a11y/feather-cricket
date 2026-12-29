import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Geometry, tau } from '../stadiums/geometry'
import { sphere } from './batting'
import { overhead } from '../core/delivery'
import type { QuickMatch } from '../core/quick/game'

function player(color: string, role: string) {
  const g = new Geometry()
  g.box(0, 0.88, 0, 0.53, 0.74, 0.4, color)
  g.box(0, 1.47, 0, 0.45, 0.44, 0.46, '#ffdfae')
  g.box(0, 1.69, 0.05, 0.55, 0.17, 0.62, color)
  g.box(0, 1.49, 0.225, 0.41, 0.12, 0.034, '#132841')
  for (const x of [-0.16, 0.16]) {
    g.box(x, 0.32, 0, 0.21, 0.54, 0.24, '#193654')
    g.box(x, 0.09, 0.05, 0.21, 0.14, 0.38, '#fffef6')
  }
  g.box(0, 0.79, 0, 0.54, 0.11, 0.41, role)
  return g
}
function ring(color: string, size: number) {
  const g = new Geometry()
  for (let i = 0; i < 40; i++)
    g.band((i * tau) / 40, ((i + 1) * tau) / 40, size, 0.038, size + 0.1, 0.038, color)
  return g
}
export class QuickView {
  private readonly actors
  private readonly arms
  private readonly indicator
  private readonly target
  private readonly bat
  private readonly ball
  private readonly all
  constructor(scene: Scene, material: ShaderMaterial, batting: string) {
    const build = (g: Geometry, id: string) => {
      const m = g.build(scene, id, material)
      m.unfreezeWorldMatrix()
      return m
    }
    const blue = '#0568d6',
      red = '#e54539'
    this.actors = Array.from({ length: 13 }, (_, i) =>
      build(
        player(
          i >= 11 === (batting === 'Harbour') ? blue : red,
          i === 1 ? '#74ff6a' : i === 0 ? '#ffe432' : '#fafaff'
        ),
        'player' + i
      )
    )
    this.arms = this.actors.map((m, i) => {
      const arms = new Geometry()
      for (const x of [-0.34, 0.34])
        arms.box(x, -0.24, 0, 0.15, 0.62, 0.18, i === 1 ? '#ffee79' : '#ffd4a2')
      const a = build(arms, 'arms' + i)
      a.parent = m
      a.position.y = 1.19
      return a
    })
    const wood = new Geometry()
    wood.box(0, 0, 0, 0.18, 0.78, 0.06, '#ffc75d')
    wood.box(0, 0.56, 0, 0.05, 0.35, 0.06, '#182644')
    this.bat = build(wood, 'match-bat')
    this.ball = build(sphere('#ff123c'), 'match-ball')
    this.indicator = build(ring('#e4ff32', 0.75), 'controlled')
    this.target = build(ring('#007ded', 0.39), 'aim')
    this.all = [...this.arms, ...this.actors, this.indicator, this.target, this.bat, this.ball]
  }
  draw(g: QuickMatch, camera: FreeCamera) {
    const aiming = !g.batting && g.phase === 'Prepare'
    const s = g.shot
    const field = g.field
    for (const [i, m] of this.actors.entries()) {
      const p = field.players[i]
      const r = g.runners.pair[i - 11]
      const x = p?.x ?? (i === 11 ? -0.67 : 1.32),
        z = p?.z ?? r!.z
      const direction = p ? p.dz : r!.direction
      const moving = p
        ? ['Chase', 'Cover'].includes(p.action) || (!i && g.phase === 'Run-up')
        : !!direction
      const dive = p ? p.action === 'Dive' || p.action === 'Slide' : !!r!.dive
      const stride = Math.sin((g.tick + g.bowl.age) * 0.26 + i)
      m.position.set(x, moving ? Math.abs(stride) * 0.1 : 0, z)
      m.rotation.y = moving ? Math.atan2(p?.dx ?? 0, direction) : Math.atan2(-x, -8.6 - z)
      m.rotation.x = dive ? 1.2 : moving ? 0.18 : 0
      m.rotation.z = moving ? stride * 0.1 : 0
      this.arms[i]!.rotation.x =
        p?.action === 'Catch' || p?.action === 'Throw' || p?.action === 'Relay'
          ? -2.65
          : dive
            ? -2
            : moving
              ? -0.6 + stride * 0.42
              : -0.18
    }
    const pos = s?.blade()
    this.bat.setEnabled(!g.runners.active && !g.runners.completed)
    this.bat.position.set(pos?.x ?? -0.25, pos?.y ?? 0.6, pos?.z ?? -8.6)
    this.bat.rotation.z = s?.swing ? Math.min(1.25, (s.tick - s.target - s.swing.delta) / 22) : -0.38
    this.indicator.position.set(field.selected.x, 0, field.selected.z)
    this.indicator.setEnabled(!g.batting && field.age > 0)
    this.target.setEnabled(aiming)
    this.target.position.set(g.bowl.aim.x, 0, g.bowl.aim.z)
    const b = s?.ball ?? { x: field.players[0]!.x, y: 2.14, z: field.players[0]!.z }
    this.ball.position.set(b.x, b.y, b.z)
    this.ball.scaling.setAll(field.age ? 2.3 : 1.28)
    camera.fov = 0.87
    if (aiming) {
      camera.fov = overhead.fov
      camera.position.set(0, overhead.height, overhead.centre + overhead.offset)
      camera.setTarget(new Vector3(0, 0, overhead.centre))
      return
    }
    const follow = Math.min(1, field.age / 40)
    const batting = g.batting
    const eye = new Vector3(batting ? 1.4 : 2, batting ? 2.5 : 4, batting ? -15 : 17)
    const focus = new Vector3(0, 0.25, batting ? -4 : -1)
    const scale = Math.min(1, Math.hypot(b.x, b.z) / 45)
    const center = new Vector3(b.x * 0.72, b.y * 0.3, b.z * 0.72)
    camera.position.copyFrom(
      Vector3.Lerp(eye, new Vector3(center.x, 17 + scale * 14, center.z + (batting ? -18 : 18)), follow)
    )
    camera.setTarget(Vector3.Lerp(focus, center, follow))
  }
  dispose() {
    for (const m of this.all) m.dispose()
  }
}
