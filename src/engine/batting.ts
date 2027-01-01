import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Geometry, polar, tau } from '../stadiums/geometry'
import type { Quality } from '../core/environment'
import { lead, type Practice } from '../core/practice'

export function sphere(color: string) {
  const mesh = new Geometry()
  const point = (i: number, j: number) =>
    polar((i * tau) / 16, 0.09 * Math.cos((j * tau) / 16), 0.09 * Math.sin((j * tau) / 16))
  for (let i = 0; i < 16; i++)
    for (let j = -4; j < 4; j++)
      mesh.quad(
        point(i, j),
        point(i + 1, j),
        point(i + 1, j + 1),
        point(i, j + 1),
        color,
        0.8 + j * 0.06
      )
  return mesh
}

export class BattingView {
  private readonly bat
  private readonly dots
  private previous?: Practice
  private readonly trail = Array.from({ length: 10 }, () => new Vector3())
  private sample = 0
  private count = 0
  private readonly focus = new Vector3()
  constructor(scene: Scene, material: ShaderMaterial) {
    const wood = new Geometry()
    wood.box(0, 0, 0, 0.18, 0.78, 0.05, '#ffd48a')
    wood.box(0, 0.58, 0, 0.052, 0.38, 0.052, '#102441')
    wood.box(0, 0.21, -0.028, 0.18, 0.12, 0.01, '#117ad4')
    this.bat = wood.build(scene, 'blade', material)
    this.dots = Array.from({ length: 10 }, (_, i) =>
      sphere(i ? '#fff590' : '#ff1945').build(scene, 'trail' + i, material)
    )
    for (const mesh of [this.bat, ...this.dots]) mesh.unfreezeWorldMatrix()
  }

  draw(p: Practice, camera: FreeCamera, actor = false, reduced = false, quality: Quality = 'Standard') {
    if (this.previous !== p) this.sample = this.count = 0
    this.previous = p
    const { x, y, z } = p.ball
    const blade = p.blade()
    this.bat.setEnabled(!actor)
    this.bat.position.set(blade.x, blade.y, blade.z)
    const hand = p.swing?.hand ?? 1
    const age = p.swing ? p.tick - p.target - p.swing.delta - lead : -lead
    this.bat.rotation.z = -hand * Math.sign(age) * Math.max(0, Math.abs(age) - 12) * 0.08
    this.bat.rotation.z = Math.max(-1, Math.min(1, this.bat.rotation.z))
    const follow = p.impact && !reduced ? Math.min(1, (p.tick - p.marker) / 70) : 0
    const focus = this.focus.set(x * follow, 0.15 + (y - 0.15) * follow, -5 + (z + 5) * follow)
    camera.position.set(focus.x + 1.8 * (1 - follow), 2.5 + follow * 4 + y * follow * 0.45, focus.z - 9)
    camera.setTarget(focus)
    const prior = this.trail[this.sample]!
    if (!this.count || prior.x !== x || prior.y !== y || prior.z !== z) {
      this.sample = (this.sample + 1) % this.trail.length
      this.trail[this.sample]!.set(x, y, z)
      this.count = Math.min(this.trail.length, this.count + 1)
    }
    const pulse = !reduced && p.marker >= 0 ? Math.max(0, 1 - (p.tick - p.marker) / 17) : 0
    const visible = reduced || quality === 'Low' ? 1 : quality === 'Standard' ? 5 : this.dots.length
    for (let i = 0; i < this.dots.length; i++) {
      const mesh = this.dots[i]!
      mesh.setEnabled(i < visible && i < this.count)
      if (i >= visible || i >= this.count) continue
      mesh.position.copyFrom(this.trail[(this.sample + this.trail.length - i) % this.trail.length]!)
      mesh.scaling.setAll(i ? (10 - i) * 0.05 : 1.24 + 0.42 * pulse)
    }

  }
  dispose() {
    for (const mesh of [this.bat, ...this.dots]) mesh.dispose()
  }
}
