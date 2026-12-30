import { axes, type Quality } from '../core/environment'
import type { Venue } from '../core/venues'
import { Geometry, polar, tau, type Point } from './geometry'

function ellipse(angle: number, x: number, z: number, y: number): Point {
  return [Math.sin(angle) * x, y, Math.cos(angle) * z]
}
function ornament(mesh: Geometry, venue: Venue, mid: number, r: number) {
  const { architecture, colors } = venue
  const at = (angle: number, offset: number, y: number) => polar(angle, r + offset, y)
  if (architecture === 'desert') {
    for (let i = 0; i < 7; i++) {
      const a = mid + (i - 3) * 0.023
      mesh.box(...at(a, 7, 3), 0.68, 6, 0.65, colors.trim, a)
      mesh.band(a, a + 0.022, r + 7, 6, r + 7, 7.4, colors.structure)
    }
  } else if (architecture === 'royal') {
    mesh.box(...at(mid, 8, 6), 19, 12, 5, colors.structure, mid)
    mesh.box(...at(mid, 5, 7), 14, 0.5, 1, colors.trim, mid)
    for (const offset of [-0.11, 0.11]) {
      mesh.box(...at(mid + offset, 5, 7), 1.2, 14, 1.2, colors.trim, mid)
      mesh.box(...at(mid + offset, 5, 14), 2, 2, 2, colors.trim, mid)
      mesh.quad(
        at(mid + offset, 4.25, 13),
        at(mid + offset + 0.025, 4.25, 13),
        at(mid + offset + 0.025, 4.25, 9.3),
        at(mid + offset, 4.25, 8.6),
        '#613d88'
      )
      mesh.band(mid + offset + 0.007, mid + offset + 0.018, r + 4.22, 10.2, r + 4.22, 11.8, colors.trim)
    }
  } else if (architecture === 'tropical') {
    for (let i = -1; i <= 1; i++) {
      const a = mid + i * 0.066
      mesh.quad(at(a - 0.035, 4, 7), at(a + 0.035, 4, 7), at(a, 9, 11), at(a, 9, 11), '#bd8a4b')
    }
  } else if (architecture === 'coastal') {
    for (let i = -2; i <= 2; i++) {
      const a = mid + i * 0.035
      mesh.box(...at(a, 2, 2.7), 0.24, 5.4, 0.24, colors.trim)
      mesh.band(a, a + 0.03, r + 2, 4.2, r + 2, 4.38, '#f7fbf3')
    }
  } else {
    mesh.box(...at(mid, 7, 5.2), 13, 6, 4, colors.structure, mid)
    mesh.band(mid - 0.08, mid + 0.08, r + 4.8, 5.8, r + 4.8, 7, colors.trim, 1, 5)
  }
}
export function venueStands(venue: Venue, quality: Quality) {
  const mesh = new Geometry(),
    { colors, architecture } = venue
  const { x, z } = axes(venue.boundary),
    { sectors, crowd, detail } = venue.presets[quality]
  const span = tau / sectors
  for (let i = 0; i < sectors; i++) {
    const mid = i * span,
      a = mid - span / 2,
      b = mid + span / 2
    const openSea = architecture === 'coastal' && Math.cos(mid) > 0.68
    const height = openSea ? 2.2 : architecture === 'royal' ? 12 : architecture === 'metro' ? 10 : 7
    const radius = Math.hypot(x * Math.sin(mid), z * Math.cos(mid)) + 4
    const band = (
      from: number,
      to: number,
      r: number,
      y: number,
      r2: number,
      h: number,
      color: string,
      surface = 1
    ) =>
      mesh.quad(
        ellipse(from, x + r, z + r, y),
        ellipse(to, x + r, z + r, y),
        ellipse(to, x + r2, z + r2, h),
        ellipse(from, x + r2, z + r2, h),
        color,
        1,
        surface
      )
    band(a, b, 3.4, 0, 3.4, 1.45, colors.structure)
    band(a + 0.008, b - 0.008, 3.2, 0.43, 3.2, 1.12, colors.trim, architecture === 'metro' ? 5 : 1)
    const rows = openSea ? 3 : detail === 1 ? 6 : 9
    for (let row = 0; row < rows; row++) {
      const rise = 1.45 + (row * (height - 1.45)) / rows
      const r = 4 + row * 1.03
      band(a, b, r, rise, r + 1.04, rise + 0.37, colors.structure)
      const seats = Math.round(15 * crowd * venue.crowd)
      for (let seat = 0; seat < seats; seat++) {
        const angle = a + (span * (seat + 0.6)) / seats
        const shirt = [colors.trim, '#e9f4e9', '#465db9', '#cb8655', '#238f86'][
          (row * 7 + seat * 17 + i) % 5
        ]!
        band(angle, angle + span / (seats * 2), r, rise + 0.03, r, rise + 0.47, shirt, 4)
        if (detail > 1)
          band(
            angle,
            angle + span / (seats * 2.8),
            r - 0.06,
            rise + 0.45,
            r - 0.06,
            rise + 0.61,
            '#d5c8a9',
            4
          )
      }
    }
    band(a, b, 4 + rows, height, 4 + rows, height + 0.55, colors.trim)
    if (!openSea && architecture !== 'desert') {
      const lip = height + (architecture === 'royal' ? 5 : 2.6)
      const slope = architecture === 'alpine' ? 2 : architecture === 'tropical' ? 1.6 : 0.5
      band(a, b, 4 + rows, lip + slope, 4, lip, colors.trim)
      band(a, b, 4, lip, 4, lip + 0.28, colors.structure)
      if (i % 2 === 0) mesh.box(...polar(a, radius + rows, lip / 2), 0.29, lip, 0.29, colors.trim)
    }
    if (i % 7 === 0 && !openSea) ornament(mesh, venue, mid, radius)
    if (i % 9 === 3 && !openSea) {
      mesh.box(...polar(mid, radius + rows + 2, 13), 0.55, 26, 0.55, colors.structure, mid)
      mesh.box(...polar(mid, radius + rows + 1, 25), 7, 3, 0.55, colors.structure, mid)
      for (let j = -2; j <= 2; j++)
        mesh.box(...polar(mid + j * 0.015, radius + rows + 0.65, 25), 0.53, 1.9, 0.16, '#fff3c8', mid)
    }
  }
  return mesh
}

export function venueLandscape(venue: Venue, quality: Quality) {
  const mesh = new Geometry()
  const type = venue.architecture,
    detail = venue.presets[quality].detail
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64,
      b = ((i + 1) * tau) / 64
    mesh.band(a, b, 240, -12, 240, 240, '#ffffff', 1, 0)
    mesh.quad(polar(a, 240, 240), polar(b, 240, 240), [0, 240, 0], [0, 240, 0], '#ffffff', 1, 0)
    if (type === 'coastal') {
      mesh.band(a, b, 67, -0.67, 235, -0.9, Math.cos(a) > 0.15 ? '#4689ae' : '#557f71')
      if (i % 3 === 0) mesh.band(a, b, 116 + (i % 9), -0.61, 118 + (i % 9), -0.6, '#a4d9df')
    } else if (type === 'desert') {
      const ridge = (angle: number) =>
        8 + 9 * (0.5 + 0.5 * Math.sin(angle * 4)) + 3 * Math.cos(angle * 9)
      for (let layer = 0; layer < 3; layer++) {
        const r = 103 + layer * 27
        const high = 9 + layer * 5
        mesh.quad(
          polar(a, r, 0),
          polar(b, r, 0),
          polar(b, r + 9, ridge(b) + high),
          polar(a, r + 9, ridge(a) + high),
          ['#af7752', '#d6a274', '#e7b18a'][layer]!
        )
        mesh.quad(
          polar(a, r + 9, ridge(a) + high),
          polar(b, r + 9, ridge(b) + high),
          polar(b, r + 20, 0),
          polar(a, r + 20, 0),
          '#754f50',
          0.94
        )
      }
    } else {
      const hills = type === 'alpine' || type === 'summit'
      const peak = (hills ? 40 : 16) + (hills ? 24 : 8) * Math.sin(a * 6) + 8 * Math.cos(a * 13)
      const color = type === 'tropical' ? '#277a53' : type === 'royal' ? '#a47d91' : '#668f9f'
      const near = 154 + Math.sin(a * 11) * 12
      mesh.quad(
        polar(a - 0.16, near, 0),
        polar(a, near, peak),
        polar(a + 0.19, near + 9, 0),
        polar(a + 0.19, near + 9, 0),
        color,
        i % 2 ? 0.91 : 1
      )
      if (type === 'alpine')
        mesh.quad(
          polar(a - 0.055, near, peak * 0.69),
          polar(a, near, peak + 0.03),
          polar(a + 0.065, near + 3, peak * 0.64),
          polar(a + 0.012, near + 2, peak * 0.75),
          '#edf7fa'
        )
    }
    if (type === 'summit') {
      const { x, z } = axes(venue.boundary)
      mesh.quad(
        ellipse(a, x + 20, z + 20, -0.4),
        ellipse(b, x + 20, z + 20, -0.4),
        ellipse(b, x + 29, z + 29, -14),
        ellipse(a, x + 29, z + 29, -14),
        i % 2 ? '#495365' : '#647080'
      )
    }
    if (type === 'metro' || (type === 'coastal' && Math.cos(a) < -0.3)) {
      const h = 13 + ((i * 37) % 42),
        r = 111 + ((i * 13) % 30)
      mesh.box(...polar(a, r, h / 2), 6 + (i % 6), h, 8, venue.colors.structure, a)
      if (detail > 1)
        for (let floor = 4; floor < h; floor += 6)
          mesh.band(
            a - 0.018,
            a + 0.018,
            r - 4.2,
            floor,
            r - 4.2,
            floor + 1.35,
            i % 2 ? '#ffd686' : '#77cddd',
            1,
            5
          )
    }
    if (type === 'tropical' && i % 2 === 0) {
      const r = 105 + (i % 6),
        h = 12 + (i % 7)
      mesh.box(...polar(a, r, h / 2), 0.37, h, 0.39, '#806945', a)
      for (let leaf = 0; leaf < detail * 2; leaf++) {
        const angle = a + 0.024 * (leaf - detail)
        mesh.quad(
          polar(a, r, h),
          polar(angle, r + leaf - 2, h + 2),
          polar(angle + 0.027, r + 3, h - 2),
          polar(a, r, h),
          '#348b52',
          leaf % 2 ? 0.7 : 1
        )
      }
    }
  }
  return mesh
}

export function fixtures(venue: Venue, mesh: Geometry) {
  const { x, z } = axes(venue.boundary)
  const { colors } = venue
  for (const end of [-1, 1]) {
    mesh.box(0, 3, end * (z + 2), 11, 6, 0.3, '#edf4e8')
    mesh.box(end * 12, 2, -z - 5, 9, 4, 4, colors.structure)
    mesh.box(end * 12, 1.5, -z - 2.96, 2.8, 3, 0.12, '#172337')
    mesh.box(end * 16, 1, -z + 1.6, 6, 0.38, 1.1, colors.trim)
  }
  mesh.box(26, 0.42, z - 16, 6, 0.84, 4, colors.structure)
  mesh.box(26, 0.96, z - 16, 2.2, 0.25, 2.2, colors.trim)
  mesh.box(-x - 10, 11, 4, 7, 3, 8, colors.structure)
  mesh.box(-x - 6.4, 11.1, 4, 0.18, 1.6, 7, '#79add0')
  mesh.quad([-8, 9, z + 5], [8, 9, z + 5], [8, 14, z + 5], [-8, 14, z + 5], '#254565', 1, 6)
  mesh.box(0, 14.1, z + 5, 16.6, 0.3, 0.35, colors.trim)
  return mesh
}
