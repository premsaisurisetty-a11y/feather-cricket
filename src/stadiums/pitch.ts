import { axes } from '../core/environment'
import type { Venue } from '../core/venues'
import { Geometry, tau, type Point } from './geometry'
import type { Ground } from '../engine/assets'

export function outfield(ground: Ground, venue?: Venue) {
  const mesh = new Geometry()
  const size = axes(venue?.boundary ?? ground.radius)
  for (let i = -24; i < 24; i++) {
    const x = i * 4
    const turfX = size.x + 18
    const turfZ = size.z + (venue?.architecture === 'coastal' ? 6 : 18)
    const depth = (edge: number) =>
      !venue || venue.id === ground.id ? 80 : turfZ * Math.sqrt(Math.max(0, 1 - (edge / turfX) ** 2))
    if (venue && venue.id !== ground.id && (x >= turfX || x + 4 <= -turfX)) continue
    const leftDepth = depth(x),
      rightDepth = depth(x + 4)
    mesh.quad(
      [x, 0, -leftDepth],
      [x + 4, 0, -rightDepth],
      [x + 4, 0, rightDepth],
      [x, 0, leftDepth],
      (venue && venue.id !== ground.id ? venue.colors.grass : ground.grass)[Math.abs(i) % 2]!,
      1,
      2
    )
  }
  for (let i = 0; i < 192; i++) {
    const a = (tau * i) / 192
    const b = (tau * (i + 1)) / 192
    const point = (angle: number, offset: number): Point => [
      (size.x + offset) * Math.sin(angle),
      0.045,
      (size.z + offset) * Math.cos(angle)
    ]
    mesh.quad(point(a, 0), point(b, 0), point(b, 0.24), point(a, 0.24), i % 4 ? '#ffffff' : '#16c7ae')
    if (i % 2) mesh.band(a, b, 27.4, 0.012, 27.5, 0.012, '#f4ffdc')
  }
  return mesh
}

export function pitch(color = '#e5bd7d') {
  const mesh = new Geometry()
  mesh.quad(
    [-1.525, 0.01, -11.4],
    [1.525, 0.01, -11.4],
    [1.525, 0.01, 11.4],
    [-1.525, 0.01, 11.4],
    color,
    1,
    3
  )
  for (const end of [-1, 1]) {
    const z = 10.06 * end
    mesh.box(0, 0.015, z, 2.7, 0.006, 0.052, '#fffef5')
    mesh.box(0, 0.015, z - end * 1.22, 3.65, 0.006, 0.052, '#fffef5')
    for (const x of [-1.32, 1.32]) {
      mesh.box(x, 0.015, z - end * 0.11, 0.05, 0.006, 2.8, '#fffef5')
    }
  }
  return mesh
}

export function wickets() {
  const mesh = new Geometry()
  for (const z of [-10.06, 10.06]) {
    for (const x of [-0.098, 0, 0.098]) {
      // Project the stumps onto the strip in the same direction as the stand lighting.
      mesh.quad(
        [x - 0.022, 0.02, z],
        [x + 0.022, 0.02, z],
        [x + 0.6, 0.02, z + 0.34],
        [x + 0.56, 0.02, z + 0.34],
        '#a57b51'
      )
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16
        const ring = (angle: number, h: number): Point => [
          x + 0.02 * Math.sin(angle),
          h,
          z + 0.02 * Math.cos(angle)
        ]
        for (const [low, high, color] of [
          [0.018, 0.18, '#ffb221'],
          [0.18, 0.204, '#fff7e3'],
          [0.204, 0.53, '#1262c3'],
          [0.53, 0.554, '#fff7e3'],
          [0.554, 0.728, '#ffb221']
        ] as const) {
          const b = a + tau / 16
          mesh.quad(
            ring(a, low),
            ring(b, low),
            ring(b, high),
            ring(a, high),
            color,
            0.76 - 0.31 * Math.sin(a) - 0.14 * Math.cos(a)
          )
        }
      }
    }
    for (const x of [-0.049, 0.049]) {
      mesh.box(x, 0.734, z, 0.108, 0.014, 0.015, '#ffe3a0')
      mesh.box(x, 0.735, z, 0.066, 0.026, 0.026, '#ffad21')
    }
  }
  return mesh
}
