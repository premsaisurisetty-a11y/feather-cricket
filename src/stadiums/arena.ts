import { Geometry, polar, tau } from './geometry'
import type { Ground } from '../engine/assets'

export function arena(ground: Ground) {
  const mesh = new Geometry()
  const r = ground.radius + 3
  const span = tau / ground.sectors
  // A stable seat pattern keeps the stadium identical across scene resets.
  let seed = 354
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let sector = 0; sector < ground.sectors; sector++) {
    const mid = span * sector
    const start = mid - span / 2
    const end = mid + span / 2
    const accent = ['#1750a7', '#ffb720', '#089a92', '#184bb4'][sector % 4]!
    mesh.band(start, end, r, -0.2, r, 1.6, '#103460')
    mesh.band(start, end, r, 1.6, r, 1.78, '#ffcf42')
    mesh.band(start + 0.002, end - 0.002, r - 0.4, 0.06, r - 0.4, 1.52, accent)
    for (let i = 0; i < 4; i++) {
      const angle = mid + (i - 2) * 0.009
      mesh.band(angle, angle + 0.005, r - 0.5, 0.36, r - 0.5, 1.22, '#ffffff')
    }
    for (const tier of [0, 1]) {
      const offset = r + 0.1 + tier * 6.6
      const base = 1.8 + tier * 5
      mesh.band(start, end, offset, base, offset + 6.6, base + 4, '#153560')
      for (let row = 0; row < 7; row++) {
        const radius = offset + row * 0.91
        const y = base + row * 0.57
        mesh.band(start, end, radius, y, radius, y + 0.53, '#204678')
        for (let seat = 0; seat < 12; seat++) {
          const a = start + (span * (seat + 0.55)) / 18
          const index = Math.floor(random() * ground.seats.length)
          mesh.band(
            a,
            a + span / 18,
            radius - 0.45,
            y,
            radius - 0.45,
            y + 0.49,
            ground.seats[index]!,
            tier ? 0.84 : 1,
            4
          )
          if (seat % 3 === 0)
            mesh.band(
              a + 0.0015,
              a + span / 28,
              radius - 0.48,
              y + 0.45,
              radius - 0.48,
              y + 0.58,
              '#f2cf9d',
              1,
              4
            )
        }
      }
      mesh.band(start, end, offset + 5.8, base + 4, offset + 5.8, base + 4.72, accent)
      mesh.band(start, end, offset + 5.8, base + 4.72, offset + 5.8, base + 5, '#f8ffff')
      mesh.band(start, end, offset + 5.8, base + 5, offset + 6.6, base + 5, '#c7ddea')
    }
    if (sector % 8 === 0) {
      mesh.box(...polar(mid, r + 13, 9), 16, 5, 5, '#153564', mid)
      for (let i = -2; i <= 2; i++) {
        mesh.box(...polar(mid + i * 0.042, r + 10.4, 9.2), 2.7, 2.5, 0.1, '#5295b8', mid)
      }
      mesh.box(...polar(mid, r + 12, 12), 19, 0.65, 8, '#f9ffff', mid)
      mesh.box(...polar(mid, r + 11, 14.5), 15.6, 5, 1, '#102647', mid)
      mesh.box(...polar(mid, r + 11, 17), 16, 0.28, 1.2, '#cbff39', mid)
      // Original five-row LED lettering on the practice pavilion.
      const letters = [
        ['111', '100', '110', '100', '100'],
        ['111', '100', '110', '100', '111'],
        ['010', '101', '111', '101', '101'],
        ['111', '010', '010', '010', '010'],
        ['101', '101', '111', '101', '101'],
        ['111', '100', '110', '100', '111'],
        ['110', '101', '110', '101', '101']
      ]
      letters.forEach((letter, i) =>
        letter.forEach((line, row) => {
          for (let col = 0; col < 3; col++) {
            if (line[col] === '1') {
              const angle = mid + (i * 4 + col - 13) * 0.007
              mesh.band(
                angle - 0.0036,
                angle + 0.0036,
                r + 10,
                15.85 - row * 0.54,
                r + 10,
                16.41 - row * 0.54,
                '#f4fffd'
              )
            }
          }
        })
      )
    } else {
      const peak = 13.3 + (sector % 2) * 0.8
      mesh.box(...polar(start, r + 12, 8), 0.31, 14, 0.31, '#c6ddea')
      mesh.band(start, end, r + 14, peak - 1.5, r + 2, peak, '#5e7ba2')
      mesh.band(start, end, r + 2, peak, r + 2, peak + 0.6, '#ffffff')
      mesh.band(start, end, r + 2, peak + 0.6, r + 14, peak - 0.78, '#deefff')
      for (const a of [start, mid, end]) {
        mesh.band(a, a + 0.005, r + 14, peak - 1.6, r + 1.99, peak - 0.06, '#2c507c')
      }
    }
    const [x, , z] = polar(mid, r + 10, 0)
    mesh.box(x, 14, z, 0.095, 6, 0.095, '#63768d')
    mesh.quad(
      [x, 17, z],
      [x + 2.5, 16.8, z - 0.4],
      [x + 2.5, 15.45, z - 0.4],
      [x, 15.65, z],
      ['#fd6439', '#ffc32b', '#1388ec', '#07cfaf'][sector % 4]!
    )
  }
  for (const side of [-1, 1]) {
    for (const angle of [0.45, 1.14, 2.42]) {
      const a = angle * side
      const [x, , z] = polar(a, r + 16, 0)
      mesh.box(x, 14, z, 0.82, 28, 0.82, '#8498b6', a)
      mesh.box(x, 28, z, 10.2, 5.5, 0.65, '#284568', a)
      for (let i = -5; i <= 5; i++) {
        for (let j = -2; j <= 2; j++) {
          mesh.box(...polar(a + i * 0.012, r + 15.61, 28 + j), 0.79, 0.84, 0.14, '#ffffed', a)
        }
      }
    }
  }
  return mesh
}

export function landscape() {
  const mesh = new Geometry()
  for (let i = 0; i < 64; i++) {
    const a = (tau * i) / 64
    mesh.band(a, a + tau / 64, 250, -10, 250, 250, '#ffffff', 1, 0)
    mesh.quad(
      polar(a, 250, 250),
      polar(a + tau / 64, 250, 250),
      [0, 250, 0],
      [0, 250, 0],
      '#ffffff',
      1,
      0
    )
    const peak = polar(a, 175, 28 + 14 * Math.sin(7 * a) + 9 * Math.cos(13 * a))
    mesh.quad(polar(a - 0.2, 150, 0), peak, polar(a + 0.2, 145, 0), polar(a, 140, 0), '#7ecac2')
    mesh.quad(polar(a - 0.2, 150, 0), peak, polar(a, 142, 0), polar(a, 140, 0), '#589bac')
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i * tau) / 16 + 0.14
    const level = 35 + ((i * 17) % 33)
    for (let j = -3; j <= 3; j++) {
      const a = angle + j * 0.043
      const size = 13 - Math.abs(j) * 2.9 + Math.sin(j * 4)
      for (let k = 0; k < 14; k++) {
        const p = (step: number) =>
          polar(a + (size * Math.cos(step)) / 172, 170, level + size * Math.sin(step) * 0.69)
        const center = polar(a, 170, level)
        mesh.quad(
          center,
          p((k * tau) / 14),
          p(((k + 1) * tau) / 14),
          center,
          k < 7 ? '#ffffff' : '#ebfaff'
        )
      }
    }
  }
  return mesh
}
