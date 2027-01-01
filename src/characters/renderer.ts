import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { farPose, graphics } from '../presentation/graphics'
import type { Quality } from '../core/environment'
import { model } from './model'
import { bones, skeleton, validate, Mixer, type Config, type Bone, type Action, type XYZ } from './rig'

const cache = new Map<string, ReturnType<typeof model>>()
function source(c: Config, low: boolean) {
  // Distant silhouettes omit lettering. Pool immutable source arrays across squad members.
  const key = JSON.stringify([
    c.species,
    c.kit,
    c.jersey,
    c.accent,
    c.helmet,
    c.ink,
    c.captain,
    low ? 0 : c.number,
    c.feather,
    c.pattern,
    c.eyes,
    c.beak,
    c.sunglasses,
    c.wingAccent,
    c.batTint,
    c.gloveTint,
    c.padTint,
    c.shoeTint,
    low
  ])
  let asset = cache.get(key)
  if (asset) cache.delete(key)
  else {
    asset = model(c, low)
    if (cache.size >= 32) cache.delete(cache.keys().next().value!)
  }
  cache.set(key, asset)
  return asset
}
export class CharacterRenderer {
  readonly mesh: Mesh
  readonly mixer = new Mixer()
  readonly matrices = Object.fromEntries(bones.map((k) => [k, Matrix.Identity()])) as Record<
    Bone,
    Matrix
  >
  private data
  private buffer
  readonly rig
  readonly loadMs
  elapsedMs = 0
  private far = false
  private lastPose = -Infinity
  private readonly matrixScale = Matrix.Identity()
  private readonly grip = new Vector3()
  private readonly hand = new Vector3()
  private readonly origin = new Vector3()
  private readonly mid = new Vector3()
  private readonly direction = new Vector3()

  poseDue(action: Action, tick: number, distanceSquared: number, quality: Quality, keyPose: boolean) {
    this.far = farPose(this.far, distanceSquared)
    const detail = graphics[quality]
    const interval = this.far ? detail.distantPose : detail.nearPose
    if (!keyPose && action === this.mixer.current && tick >= this.lastPose &&
        tick - this.lastPose < interval) return false
    this.lastPose = tick
    return true
  }
  constructor(
    scene: Scene,
    material: ShaderMaterial,
    readonly c: Config,
    low = false
  ) {
    const start = performance.now()
    this.rig = skeleton(c)
    validate(this.rig)
    this.data = source(c, low)
    this.buffer = Float32Array.from(this.data.positions)
    const mesh = (this.mesh = new Mesh(c.species, scene))
    const v = new VertexData()
    v.positions = this.buffer
    v.colors = this.data.colors
    v.indices = this.data.indices
    v.applyToMesh(mesh, true)
    mesh.material = material
    mesh.scaling.setAll(c.scale)
    // Bind-space parts overlap at the origin. Use conservative posed bounds for frustum culling.
    mesh.setBoundingInfo(new BoundingInfo(new Vector3(-2, -1, -2), new Vector3(2, 3, 2)))
    this.loadMs = performance.now() - start
  }
  draw(a: Action, t: number, elapsed: number, clock: number, target?: XYZ, blade?: XYZ, handSide: 1 | -1 = 1, locked = false) {
    const start = performance.now()
    const pose = this.mixer.update(this.c, a, t, elapsed, handSide, locked)
    const m = this.matrices
    for (const k of bones) {
      const [x, y, z] = pose[k],
        { parent, offset } = this.rig[k]
      Matrix.RotationYawPitchRollToRef(y, x, z, m[k])
      if (k === 'eyes' && clock % 360 < 10) {
        Matrix.ScalingToRef(1, 0.11, 1, this.matrixScale)
        m[k].multiplyToRef(this.matrixScale, m[k])
      }
      m[k].setTranslationFromFloats(...offset)
      if (parent) m[k].multiplyToRef(m[parent as Bone], m[k])
    }
    if (a === 'Trophy lifting') m.trophy.setTranslationFromFloats(0, this.rig.pelvis.offset[1] + 1.55, 0)
    if (blade) {
      // Pin the authored blade centre without losing the stroke's grip and tilt.
      const axes = m.bat.m
      m.bat.setTranslationFromFloats(blade[0] + 0.61 * axes[4]!, blade[1] + 0.61 * axes[5]!,
        blade[2] + 0.61 * axes[6]!)
    }
    const bat =
      this.c.kit === 'Batting' && !['Running', 'Sprinting', 'Sliding stop', 'Turning'].includes(a)
    if (bat || target || a === 'Trophy lifting') {
      const { grip, hand, origin, mid } = this
      if (target) grip.set(...target)
      else (a === 'Trophy lifting' ? m.trophy : m.bat).getTranslationToRef(grip)
      for (const side of ['R', 'L'] as const) {
        if (side === 'L' && target && (a === 'Throwing' || a === 'Ball release')) continue
        hand.copyFrom(grip)
        if (side === 'L') hand.y -= 0.1
        const elbow = m[`elbow${side}`], shoulder = m[`wing${side}`]
        shoulder.getTranslationToRef(origin)
        Vector3.LerpToRef(origin, hand, 0.49, mid)
        mid.z -= 0.09
        this.link(shoulder, origin, mid, -this.rig.elbowR.offset[1])
        this.link(elbow, mid, hand, 0.29)
        m[`grip${side}`].setTranslation(hand)
      }
    }
    const src = this.data.positions,
      dst = this.buffer
    for (const { bone, first, end } of this.data.parts) {
      if ((bone === 'trophy' && a !== 'Trophy lifting') || (bone === 'bat' && !bat)) {
        dst.fill(0, first, end)
        continue
      }
      const v = m[bone].m
      for (let i = first; i < end; i += 3) {
        const x = src[i]!,
          y = src[i + 1]!,
          z = src[i + 2]!
        dst[i] = x * v[0]! + y * v[4]! + z * v[8]! + v[12]!
        dst[i + 1] = x * v[1]! + y * v[5]! + z * v[9]! + v[13]!
        dst[i + 2] = x * v[2]! + y * v[6]! + z * v[10]! + v[14]!
      }
    }
    // The posed bounding box is fixed and deliberately conservative.
    this.mesh.geometry?.updateVerticesDataDirectly('position', dst, 0)
    this.elapsedMs = performance.now() - start
  }
  private link(bone: Matrix, from: Vector3, to: Vector3, length: number) {
    const d = this.direction
    to.subtractToRef(from, d)
    const size = d.length()
    Matrix.RotationYawPitchRollToRef(
      Math.atan2(-d.x, -d.z),
      Math.acos(Math.max(-1, Math.min(1, -d.y / (size || 1)))),
      0,
      bone
    )
    Matrix.ScalingToRef(1, size / length, 1, this.matrixScale)
    this.matrixScale.multiplyToRef(bone, bone)
    bone.setTranslation(from)
  }

  dispose() {
    this.mesh.dispose()
  }
}
