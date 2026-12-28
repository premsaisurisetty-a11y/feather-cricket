import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'

export type Point = [number, number, number]
export const tau = 2 * Math.PI
export function polar(angle: number, radius: number, y: number): Point {
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
}

const vertexSource = `
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection;
varying vec4 tint;
varying vec3 location;
void main() {
  tint = color;
  location = position;
  gl_Position = worldViewProjection * vec4(position, 1.);
}`

const fragmentSource = `
precision highp float;
varying vec4 tint;
varying vec3 location;
uniform vec3 eye;
float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z) - .5;
}
void main() {
  vec3 c = tint.rgb;
  if (tint.a < .5) {
    vec3 ray = normalize(location - eye);
    c = mix(vec3(.77,.93,1.), vec3(.09,.58,.94), smoothstep(.04,.47,ray.y));
    c += vec3(.29,.18,.05) * pow(max(0.,dot(ray,normalize(vec3(-.57,.38,1.)))), 12.);
  } else if (tint.a > 1.5) {
    vec2 p = location.xz;
    float fade = 1. - smoothstep(5., 33., distance(location, eye));
    float noise = grain(floor(p * 65.)) * .14 + grain(floor(p * 15.)) * .065;
    if (tint.a > 2.5) {
      float wear = (1. - smoothstep(.25, 1.55, abs(p.x))) * smoothstep(6., 9., abs(p.y));
      c -= vec3(.10,.14,.13) * wear;
      noise += grain(floor(p * 3.)) * .035;
    } else {
      c *= 1. - .14 * smoothstep(46., 59., length(p));
    }
    c += noise * fade;
  }
  gl_FragColor = vec4(c,1.);
}`

// Batch immobile, flat-shaded scenery by logical group, independent of object count.
export class Geometry {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  quad(a: Point, b: Point, c: Point, d: Point, color: string, shade = 1, surface = 1) {
    const start = this.positions.length / 3
    const hex = Number.parseInt(color.slice(1), 16)
    const scale = shade / 255
    this.positions.push(...a, ...b, ...c, ...d)
    for (let i = 0; i < 4; i++) {
      this.colors.push((hex >> 16) * scale, ((hex >> 8) & 255) * scale, (hex & 255) * scale, surface)
    }
    this.indices.push(start, start+1, start+2, start, start+2, start+3)
  }

  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: string, turn = 0) {
    const point = (side: number, top: number, end: number): Point => [
      x + (side * width * Math.cos(turn) + end * depth * Math.sin(turn)) / 2,
      y + top * height / 2,
      z + (end * depth * Math.cos(turn) - side * width * Math.sin(turn)) / 2
    ]
    for (const i of [-1,1]) {
      this.quad(point(i,-1,-1), point(i,1,-1), point(i,1,1), point(i,-1,1), color, i < 0 ? 1.05 : 0.72)
      this.quad(point(-1,-1,i), point(-1,1,i), point(1,1,i), point(1,-1,i), color, i < 0 ? 0.91 : 0.79)
      this.quad(point(-1,i,-1), point(-1,i,1), point(1,i,1), point(1,i,-1), color, i < 0 ? 0.58 : 1.12)
    }
  }

  band(from: number, to: number, r: number, y: number, endR: number, endY: number, color: string, shade = 1, surface = 1) {
    this.quad(polar(from,r,y), polar(to,r,y), polar(to,endR,endY), polar(from,endR,endY), color, shade, surface)
  }

  build(scene: Scene, name: string, material: ShaderMaterial) {
    const mesh = new Mesh(name, scene)
    const data = new VertexData()
    data.positions = this.positions
    data.indices = this.indices
    data.colors = this.colors
    data.applyToMesh(mesh)
    mesh.material = material
    mesh.freezeWorldMatrix()
    return mesh
  }
}

export function createMaterial(scene: Scene) {
  const material = new ShaderMaterial('sunlight', scene, {vertexSource, fragmentSource}, {
    attributes: ['position','color'], uniforms: ['worldViewProjection','eye']
  })
  material.backFaceCulling = false
  return material
}
