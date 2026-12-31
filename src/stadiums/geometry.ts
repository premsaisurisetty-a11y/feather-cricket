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
uniform float sceneTick;
uniform float crowdLift;
uniform vec3 homeTint;
uniform vec3 awayTint;
uniform float stadiumLight;
varying vec4 tint;
varying vec3 location;
void main() {
  tint = color;
  location = position;
  vec3 animated = position;
  if (color.a > 3.5 && color.a < 4.5) {
    float side = step(0., sin(position.x*.31+position.z*.29));
    tint.rgb = mix(color.rgb, mix(homeTint,awayTint,side),.36);
    tint.a = 1.;
    animated.y += crowdLift * (.5 + .5 * sin(sceneTick * .077 + position.x * .31 + position.z * .29));
  } else if (color.a > 4.5 && color.a < 5.5) {
    tint.rgb *= .82 + .18 * sin(position.x*.35 + position.z*.29 + sceneTick*.028);
    tint.a = 1.;
  }
  if (color.a >= .5 && color.a < 4.5) tint.rgb *= stadiumLight;
  gl_Position = worldViewProjection * vec4(animated, 1.);
}`

const fragmentSource = `
precision highp float;
varying vec4 tint;
varying vec3 location;
uniform vec3 eye;
uniform vec3 skyTop;
uniform vec3 horizon;
uniform float stadiumLight;
uniform float runs;
uniform float grainQuality;
float led(vec2 uv, float digit) {
  vec2 cell = floor(uv * vec2(3., 5.));
  if (any(lessThan(cell,vec2(0.))) || any(greaterThan(cell,vec2(2.,4.)))) return 0.;
  float mask = digit < .5 ? 31599. : digit < 1.5 ? 9362. : digit < 2.5 ? 29671. :
    digit < 3.5 ? 29391. : digit < 4.5 ? 23497. : digit < 5.5 ? 31183. :
    digit < 6.5 ? 31215. : digit < 7.5 ? 29257. : digit < 8.5 ? 31727. : 31695.;
  return mod(floor(mask / exp2(cell.y * 3. + 2. - cell.x)),2.);
}
float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z) - .5;
}
void main() {
  vec3 c = tint.rgb;
  if (tint.a < .5) {
    vec3 ray = normalize(location - eye);
    c = mix(horizon, skyTop, smoothstep(.04,.47,ray.y));
    c += stadiumLight * vec3(.29,.18,.05) * pow(max(0.,dot(ray,normalize(vec3(-.57,.38,1.)))), 12.);
  } else if (tint.a > 5.5) {
    float slot = floor((location.x + 5.7) / 3.8);
    float digit = mod(floor(runs / pow(10.,2.-slot)),10.);
    vec2 coord = vec2(fract((location.x+5.7)/3.8)*1.22-.11,(location.y-9.8)/3.35);
    c *= .62;
    if (slot >= 0. && slot < 3.) c += vec3(.42,.91,.68)*led(coord,digit);

  } else if (tint.a > 1.5) {
    vec2 p = location.xz;
    vec3 offset = location - eye;
    float d2 = dot(offset, offset);
    if (tint.a > 2.5) {
      float wear = (1. - smoothstep(.25, 1.55, abs(p.x))) * smoothstep(6., 9., abs(p.y));
      c -= vec3(.10,.14,.13) * wear;
    } else {
      c *= 1. - .14 * smoothstep(46., 59., length(p));
    }
    if (d2 < 1089.) {
      float noise = grain(floor(p * 15.)) * .065;
      if (grainQuality > 1.) noise += grain(floor(p * 65.)) * .14;
      if (tint.a > 2.5 && grainQuality > 2.) noise += grain(floor(p * 3.)) * .035;
      c += noise * (1. - smoothstep(5.,33.,sqrt(d2)));
    }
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
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }

  box(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: string,
    turn = 0
  ) {
    const point = (side: number, top: number, end: number): Point => [
      x + (side * width * Math.cos(turn) + end * depth * Math.sin(turn)) / 2,
      y + (top * height) / 2,
      z + (end * depth * Math.cos(turn) - side * width * Math.sin(turn)) / 2
    ]
    for (const i of [-1, 1]) {
      this.quad(
        point(i, -1, -1),
        point(i, 1, -1),
        point(i, 1, 1),
        point(i, -1, 1),
        color,
        i < 0 ? 1.05 : 0.72
      )
      this.quad(
        point(-1, -1, i),
        point(-1, 1, i),
        point(1, 1, i),
        point(1, -1, i),
        color,
        i < 0 ? 0.91 : 0.79
      )
      this.quad(
        point(-1, i, -1),
        point(-1, i, 1),
        point(1, i, 1),
        point(1, i, -1),
        color,
        i < 0 ? 0.58 : 1.12
      )
    }
  }

  band(
    from: number,
    to: number,
    r: number,
    y: number,
    endR: number,
    endY: number,
    color: string,
    shade = 1,
    surface = 1
  ) {
    this.quad(
      polar(from, r, y),
      polar(to, r, y),
      polar(to, endR, endY),
      polar(from, endR, endY),
      color,
      shade,
      surface
    )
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
  const material = new ShaderMaterial(
    'sunlight',
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ['position', 'color'],
      uniforms: [
        'worldViewProjection',
        'eye',
        'skyTop',
        'horizon',
        'homeTint',
        'awayTint',
        'sceneTick',
        'stadiumLight',
        'crowdLift',
        'runs',
        'grainQuality'
      ]
    }
  )
  material.backFaceCulling = false
  return material
}
