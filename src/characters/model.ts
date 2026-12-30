import { flock, type Bone, type Config } from './rig'
export function model(c: Config, low = false) {
  const b = flock[c.species],
    name = c.species,
    h = b.head,
    w = b.width,
    l = b.leg / 2,
    f = c.feather ?? b.plume,
    a = b.accent,
    j = c.jersey,
    ink = '#101932',
    white = '#fff9ed',
    gold = '#ffc038',
    bill = c.beak ?? b.bill
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    parts: { bone: Bone; first: number; end: number; index: number }[] = []
  function oval(
    bone: Bone,
    color: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    tilt = 0,
    lean = 0,
    taper = 0
  ) {
    const first = positions.length,
      index = indices.length,
      n = low ? 6 : rx > 0.19 ? 18 : 10,
      m = n / 2
    const rgb = parseInt(color.slice(1), 16)
    for (let i = 0; i <= m; i++) {
      const phi = (Math.PI * i) / m,
        up = Math.cos(phi),
        ring = Math.sin(phi)
      for (let k = 0; k < n; k++) {
        const q = (k * Math.PI * 2) / n,
          dx = Math.sin(q) * ring,
          dz = Math.cos(q) * ring
        const shape = (q: number) =>
          bone === 'bat' && rx > 0.05 ? Math.sign(q) * Math.abs(q) ** 0.22 : q
        const X = shape(dx) * rx * (1 + up * taper),
          Y = shape(up) * ry,
          Z = shape(dz) * rz * (1 + up * taper)
        const vertical = Y * Math.cos(tilt) - Z * Math.sin(tilt)
        positions.push(
          x + X * Math.cos(lean) - vertical * Math.sin(lean),
          y + X * Math.sin(lean) + vertical * Math.cos(lean),
          z + Y * Math.sin(tilt) + Z * Math.cos(tilt)
        )
        const light = (0.83 + 0.18 * up + 0.1 * dx + 0.05 * dz) / 255
        colors.push((rgb >> 16) * light, ((rgb >> 8) & 255) * light, (rgb & 255) * light, 1)
        if (i < m) {
          const t = first / 3 + i * n + k,
            next = first / 3 + i * n + ((k + 1) % n)
          indices.push(t, t + n, next, next, t + n, next + n)
        }
      }
    }
    parts.push({ bone, first, end: positions.length, index })
  }
  const head = name === 'Eagle' || name === 'Ostrich' ? a : f
  oval('pelvis', ink, 0, 0.09, 0, w * 0.89, 0.22, 0.246)
  oval('torso', j, 0, 0.345, 0, w, 0.355, w * 0.79, 0, 0, 0.05)
  oval('torso', c.accent ?? gold, 0, 0.52, 0, w * 0.95, 0.055, w * 0.75)
  oval('neck', head, 0, b.neck / 2, 0, h * 0.51, b.neck * 0.72 + 0.1, h * 0.51)
  oval('torso', white, 0, 0.624, 0, w * 0.64, 0.064, w * 0.54)
  oval(
    'head',
    head,
    0,
    0,
    0,
    h,
    h * (name === 'Owl' ? 0.87 : 1),
    h * 0.92,
    0,
    0,
    name === 'Eagle' ? 0.17 : -0.07
  )
  const flat = name === 'Duck' || name === 'Ostrich',
    hook = ['Eagle', 'Flamingo', 'Parrot'].includes(name)
  oval(
    'head',
    bill,
    0,
    -0.036,
    h * 0.8 + b.length * 0.38,
    flat ? 0.194 : h * 0.36,
    b.length * 0.67,
    flat ? 0.062 : 0.097,
    1.7,
    0,
    flat ? 0.13 : -0.46
  )
  oval(
    'beak',
    hook ? ink : bill,
    0,
    -0.053,
    b.length * 0.37,
    flat ? 0.175 : 0.079,
    b.length * 0.54,
    0.046,
    1.79
  )
  if (hook)
    oval(
      'head',
      name === 'Eagle' ? bill : ink,
      0,
      -0.095,
      h * 0.8 + b.length * 0.82,
      0.065,
      0.112,
      0.069,
      0.29,
      0,
      0.46
    )
  if (name === 'Pigeon') oval('head', white, 0, 0.029, h * 0.95, 0.073, 0.051, 0.071)
  if (name === 'Duck') oval('neck', white, 0, 0.044, 0, 0.19, 0.05, 0.19)
  if (name === 'Rooster') {
    for (let i = -1; i <= 1; i++)
      oval('crest', a, 0, 0.054, i * 0.119, 0.073, 0.15 - 0.039 * Math.abs(i), 0.102)
    oval('head', a, 0, -0.195, 0.254, 0.06, 0.098, 0.06)
  }
  if (name === 'Peacock') {
    for (let k = -5; k <= 5; k++) {
      const q = k * 0.212
      oval(
        'fan',
        k % 2 ? a : '#056b7c',
        Math.sin(q) * 0.72,
        Math.cos(q) * 0.72,
        -0.37,
        0.143,
        0.99,
        0.083,
        -0.28,
        -q
      )
      for (const [r, col] of [
        [0.1, gold],
        [0.07, '#1548a8']
      ] as const)
        oval(
          'fan',
          col,
          Math.sin(q) * 1.52,
          Math.cos(q) * 1.52,
          -0.49 + (r < 0.09 ? 0.02 : 0),
          r,
          r * 1.28,
          0.029,
          0,
          -q
        )
    }
    for (let k = -1; k <= 1; k++) oval('crest', a, k * 0.06, 0.09, 0, 0.031, 0.145, 0.033, 0, -k * 0.43)
  }
  if (name === 'Crow' || name === 'Parrot' || name === 'Sparrow' || name === 'Ostrich')
    for (let i = -1; i <= 1; i++)
      oval(
        'crest',
        name === 'Ostrich' ? ink : head,
        0.058 * i,
        0.012,
        -0.05,
        0.064,
        name === 'Crow' ? 0.16 : 0.106,
        0.076,
        -0.92,
        i * 0.29
      )
  for (const sign of [-1, 1]) {
    const side = sign === 1 ? 'R' : 'L',
      ex = b.eye * sign
    if (name === 'Owl')
      oval('crest', f, sign * 0.258, -0.042, 0, 0.103, 0.205, 0.126, 0, -sign * 0.45, -0.51)
    if (['Owl', 'Penguin', 'Parrot', 'Sparrow'].includes(name))
      oval('head', name === 'Parrot' ? white : a, ex, 0, h * 0.69, h * 0.494, h * 0.55, 0.103)
    const front =
      h * 0.82 +
      (name === 'Owl' || name === 'Penguin' || name === 'Parrot' || name === 'Sparrow' ? 0.048 : 0)
    oval('eyes', white, ex, 0.038, front, h * 0.348, h * 0.405, 0.074)
    oval('eyes', c.eyes ?? ink, ex * 0.91, 0.038, front + 0.057, h * 0.215, h * 0.275, 0.037)
    if (c.sunglasses) oval('eyes', c.sunglasses, ex, 0.04, front + 0.091, h * 0.37, h * 0.26, 0.024)
    if (!low) oval('eyes', white, ex * 0.91 + 0.017, 0.073, front + 0.091, 0.018, 0.021, 0.009)
    oval(
      'head',
      ink,
      ex,
      0.044 + h * 0.38,
      front + 0.046,
      h * 0.34,
      0.023,
      0.028,
      0,
      sign * (name === 'Eagle' || name === 'Crow' ? 0.38 : 0.11)
    )
    oval(`wing${side}`, f, 0, -b.wing * 0.53, 0, 0.127, b.wing * 0.72, 0.166, 0, 0, 0.16)
    oval(`wing${side}`, j, 0, -0.038, 0, 0.149, 0.155, 0.179)
    oval(`wing${side}`, c.accent ?? gold, 0, -0.124, 0, 0.13, 0.033, 0.161)
    for (let k = -1; k <= 1; k++)
      oval(
        `elbow${side}`,
        k === 0 || c.pattern === 'plain' ? f : c.wingAccent ?? a,
        0,
        -0.108,
        0.069 * k,
        0.088,
        b.wing * (0.65 - 0.12 * Math.abs(k)),
        0.076,
        k * 0.19,
        0,
        0.38
      )
    oval(
      `grip${side}`,
      c.kit === 'Training' ? f : c.gloveTint ?? white,
      0,
      0,
      0,
      c.kit === 'Keeper' ? 0.157 : 0.104,
      0.126,
      0.116
    )
    oval(`leg${side}`, ink, 0, -l * 0.37, 0, 0.117, l * 0.88, 0.13)
    oval(`knee${side}`, name === 'Flamingo' ? a : bill, 0, -l * 0.36, 0, 0.061, l * 0.68, 0.066)
    if (c.kit !== 'Training') oval(`knee${side}`, c.padTint ?? white, 0, -l * 0.21, 0.093, 0.103, l * 0.76, 0.063)
    oval(`foot${side}`, c.shoeTint ?? j, 0, 0, 0.059, 0.119, 0.087, 0.184)
    oval(`foot${side}`, white, 0, -0.046, 0.07, 0.122, 0.034, 0.187)
    oval(
      'tail',
      name === 'Rooster' ? '#024f59' : a,
      sign * 0.082,
      0.06,
      -b.tail * 0.54,
      0.098,
      b.tail * 0.76,
      0.104,
      name === 'Rooster' ? -0.55 : -1.27,
      sign * 0.24
    )
  }
  if (c.kit === 'Batting') {
    oval('helmet', c.helmet ?? j, 0, h * 0.65, 0, h * 1.06, h * 0.55, h * 1.04)
    oval('helmet', ink, 0, h * 0.54, h * 0.68, h * 1.04, 0.031, h * 0.82)
    oval('helmet', c.accent ?? gold, 0, h * 0.77, h, 0.051, 0.057, 0.021)
    oval('bat', ink, 0, -0.11, 0, 0.036, 0.24, 0.037)
    oval('bat', c.batTint ?? '#ffcc77', 0, -0.61, 0, 0.11, 0.416, 0.051)
    oval('bat', j, 0, -0.465, 0.04, 0.078, 0.106, 0.014)
  }
  if (c.captain) {
    oval('wingL', c.ink ?? white, 0, -0.085, 0, 0.155, 0.051, 0.18)
    oval('torso', gold, -0.12, 0.427, w * 0.742, 0.042, 0.053, 0.023)
  }
  if (!low) {
    const digits = [
      '1110111',
      '0010010',
      '1011101',
      '1011011',
      '0111010',
      '1101011',
      '1101111',
      '1010010',
      '1111111',
      '1111011'
    ]
    const number = String(c.number)
    for (const [i, d] of [...number].entries())
      for (let k = 0; k < 7; k++)
        if (digits[+d]![k] === '1') {
          const bar = k % 3 === 0
          oval(
            'torso',
            c.ink ?? white,
            0.133 * (i - (number.length - 1) / 2) + (bar ? 0 : k % 3 === 1 ? -0.049 : 0.049),
            0.341 + (bar ? 1 - k / 3 : k < 3 ? 0.5 : -0.5) * 0.092,
            -w * 0.79,
            0.017,
            bar ? 0.068 : 0.06,
            0.021,
            0,
            bar ? Math.PI / 2 : 0
          )
        }
    oval('trophy', gold, 0, 0.22, 0, 0.18, 0.193, 0.18, 0, 0, 0.5)
    oval('trophy', gold, 0, 0.034, 0, 0.05, 0.14, 0.05)
    oval('trophy', ink, 0, -0.057, 0, 0.122, 0.042, 0.122)
  }
  return { positions: new Float32Array(positions), indices, colors, parts }
}
