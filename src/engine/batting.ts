import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Geometry, polar, tau } from '../stadiums/geometry'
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
  private readonly trail: Vector3[] = []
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

  draw(p: Practice, camera: FreeCamera) {
    if (this.previous !== p) this.trail.length = 0
    this.previous = p
    const { x, y, z } = p.ball
    const blade = p.blade()
    this.bat.position.set(blade.x, blade.y, blade.z)
    const hand = p.swing?.hand ?? 1
    const age = p.swing ? p.tick - p.target - p.swing.delta - lead : -lead
    this.bat.rotation.z = -hand * Math.sign(age) * Math.max(0, Math.abs(age) - 12) * 0.08
    this.bat.rotation.z = Math.max(-1, Math.min(1, this.bat.rotation.z))
    const follow = p.impact ? Math.min(1, (p.tick - p.marker) / 33) : 0
    const focus = new Vector3(x * follow, 0.15 + (y - 0.15) * follow, -5 + (z + 5) * follow)
    camera.position.set(focus.x, 2.15 + follow * 4 + y * follow * 0.45, focus.z - 9)
    camera.setTarget(focus)
    const pos = new Vector3(x, y, z)
    if (!this.trail[0]?.equals(pos)) this.trail.unshift(pos)
    this.trail.length = Math.min(this.trail.length, this.dots.length)
    const pulse = p.marker >= 0 ? Math.max(0, 1 - (p.tick - p.marker) / 22) : 0
    this.dots.forEach((mesh, i) => {
      mesh.position.copyFrom(this.trail[i] ?? pos)
      mesh.scaling.setAll(i ? (10 - i) * 0.065 : 1 + 1.5 * pulse)
    })
  }
  dispose() {
    for (const mesh of [this.bat, ...this.dots]) mesh.dispose()
  }
}
