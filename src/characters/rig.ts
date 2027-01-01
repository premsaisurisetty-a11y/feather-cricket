import { ease } from '../presentation/motion'
import { strokes, type Stroke } from '../core/practice'
type Profile = 'Short' | 'Standard' | 'Tall'
function bird(
  profile: Profile,
  plume: string,
  accent: string,
  bill: string,
  leg: number,
  neck: number,
  width: number,
  head: number,
  eye: number,
  length: number,
  wing: number,
  tail: number,
  tempo: number,
  gesture: number
) {
  return {
    profile,
    plume,
    accent,
    bill,
    leg,
    neck,
    width,
    head,
    eye,
    length,
    wing,
    tail,
    tempo,
    gesture
  }
}
export const flock = {
  Pigeon: bird(
    'Standard',
    '#748db4',
    '#1cbca5',
    '#435273',
    0.49,
    0.18,
    0.34,
    0.31,
    0.13,
    0.19,
    0.34,
    0.34,
    1.32,
    1
  ),
  Rooster: bird(
    'Standard',
    '#fff1d1',
    '#f13339',
    '#ffab18',
    0.53,
    0.19,
    0.32,
    0.29,
    0.12,
    0.23,
    0.32,
    0.47,
    1.22,
    1.5
  ),
  Eagle: bird(
    'Standard',
    '#693b29',
    '#fff8da',
    '#ffa51b',
    0.52,
    0.15,
    0.39,
    0.34,
    0.145,
    0.3,
    0.42,
    0.37,
    0.76,
    1.15
  ),
  Crow: bird(
    'Standard',
    '#202040',
    '#505387',
    '#10172d',
    0.56,
    0.16,
    0.31,
    0.28,
    0.12,
    0.31,
    0.39,
    0.43,
    0.94,
    0.8
  ),
  Duck: bird(
    'Short',
    '#086958',
    '#fff6cf',
    '#ff9f0e',
    0.36,
    0.12,
    0.37,
    0.34,
    0.153,
    0.32,
    0.3,
    0.24,
    1.1,
    1.28
  ),
  Parrot: bird(
    'Standard',
    '#ee314e',
    '#1fcbe0',
    '#ffe051',
    0.45,
    0.14,
    0.33,
    0.32,
    0.14,
    0.24,
    0.37,
    0.53,
    1.21,
    1.4
  ),
  Owl: bird(
    'Short',
    '#905130',
    '#ffe0a1',
    '#ffae21',
    0.37,
    0.08,
    0.39,
    0.41,
    0.174,
    0.16,
    0.36,
    0.19,
    0.68,
    0.74
  ),
  Peacock: bird(
    'Standard',
    '#1458bc',
    '#00b894',
    '#f8b956',
    0.56,
    0.24,
    0.3,
    0.28,
    0.12,
    0.18,
    0.33,
    0.64,
    0.87,
    1.25
  ),
  Penguin: bird(
    'Short',
    '#172945',
    '#fff6da',
    '#ff8831',
    0.28,
    0.1,
    0.4,
    0.35,
    0.14,
    0.21,
    0.42,
    0.16,
    1.4,
    1.12
  ),
  Flamingo: bird(
    'Tall',
    '#ff82a6',
    '#ff3e73',
    '#ffc4aa',
    0.82,
    0.44,
    0.27,
    0.25,
    0.11,
    0.3,
    0.31,
    0.26,
    0.78,
    1
  ),
  Sparrow: bird(
    'Short',
    '#b77540',
    '#ffdea3',
    '#53311f',
    0.39,
    0.09,
    0.28,
    0.26,
    0.11,
    0.15,
    0.27,
    0.29,
    1.56,
    1.32
  ),
  Ostrich: bird(
    'Tall',
    '#212439',
    '#efd0af',
    '#fa996e',
    0.78,
    0.53,
    0.36,
    0.244,
    0.113,
    0.22,
    0.38,
    0.31,
    0.84,
    1.38
  )
}
export type Species = keyof typeof flock
export const species = Object.keys(flock) as Species[]
export const kits = ['Training', 'Batting', 'Keeper'] as const
export type Kit = (typeof kits)[number]
export const locomotion = [
  'Idle',
  'Walking',
  'Jogging',
  'Running',
  'Sprinting',
  'Turning',
  'Stopping',
  'Recovery'
] as const
export const bowling = [
  'Bowling stance',
  'Bowling run-up',
  'Fast delivery',
  'Medium delivery',
  'Swing delivery',
  'Spin delivery',
  'Ball release',
  'Follow-through'
] as const
export const fielding = [
  'Fielding ready',
  'Ground collection',
  'Running collection',
  'Diving left',
  'Diving right',
  'Sliding stop',
  'Catching',
  'Aerial catching',
  'Throwing',
  'Wicketkeeping',
  'Stumping',
  'Run-out attempt'
] as const
export const reactions = [
  'Appealing',
  'Wicket',
  'Boundary',
  'Half-century',
  'Century',
  'Disappointment',
  'Victory',
  'Defeat',
  'Player entrance',
  'Trophy lifting'
] as const
export const actions = [
  ...locomotion,
  'Batting stance',
  ...(Object.keys(strokes) as Stroke[]),
  ...bowling,
  ...fielding,
  ...reactions
] as const
export type Action = (typeof actions)[number]
export type Config = {
  species: Species
  kit: Kit
  accent?: string
  ink?: string
  helmet?: string
  captain?: boolean
  playerId?: string
  jersey: string
  number: number
  scale: number
  feather?: string
  pattern?: 'stripe' | 'plain'
  eyes?: string
  beak?: string
  sunglasses?: string
  wingAccent?: string
  batTint?: string
  gloveTint?: string
  padTint?: string
  shoeTint?: string
  celebration?: (typeof reactions)[number]
}
export function config(species: Species, kit: Kit = 'Training', jersey = '#1262da', number = 7): Config {
  return { species, kit, jersey, number, scale: 1 }
}
export type XYZ = [number, number, number]
export function skeleton(c: Config) {
  const b = flock[c.species]
  if (
    !b ||
    !kits.includes(c.kit) ||
    !(c.scale >= 0.7 && c.scale <= 1.3) ||
    !Number.isInteger(c.number) ||
    c.number < 0 ||
    c.number > 99 ||
    [c.jersey, c.accent, c.helmet, c.ink, c.feather, c.eyes, c.beak].some(
      (x) => x !== undefined && !/^#[a-f0-9]{6}$/i.test(x)
    ) ||
    (c.celebration && !reactions.includes(c.celebration)) ||
    (c.pattern && !['stripe', 'plain'].includes(c.pattern))
  )
    throw Error('Invalid bird configuration or scale')
  function joint(parent: string, x = 0, y = 0, z = 0) {
    return { parent, offset: [x, y, z] as XYZ }
  }
  const w = b.width * 0.9,
    l = b.leg * 0.5
  return {
    root: joint(''),
    pelvis: joint('root', 0, b.leg),
    torso: joint('pelvis'),
    neck: joint('torso', 0, 0.59),
    head: joint('neck', 0, b.neck + 0.17, 0.04),
    beak: joint('head', 0, -0.06, b.head * 0.78),
    eyes: joint('head'),
    helmet: joint('head'),
    wingL: joint('torso', -w, 0.48),
    wingR: joint('torso', w, 0.48),
    elbowL: joint('wingL', 0, -b.wing),
    elbowR: joint('wingR', 0, -b.wing),
    gripL: joint('elbowL', 0, -0.29),
    gripR: joint('elbowR', 0, -0.29),
    bat: joint('gripR'),
    legL: joint('pelvis', -0.14),
    legR: joint('pelvis', 0.14),
    kneeL: joint('legL', 0, -l),
    kneeR: joint('legR', 0, -l),
    footL: joint('kneeL', 0, -l + 0.08),
    footR: joint('kneeR', 0, -l + 0.08),
    tail: joint('pelvis', 0, 0.13, -0.21),
    fan: joint('tail'),
    crest: joint('head', 0, b.head * 0.88),
    trophy: joint('gripR')
  }
}
export type Rig = ReturnType<typeof skeleton>
export type Bone = keyof Rig
const reference = skeleton(config('Pigeon'))
export const bones = Object.keys(reference) as Bone[]
export function validate(rig: Rig) {
  const seen = new Set([''])
  for (const name of bones) {
    const j = rig[name]
    if (!j || !seen.has(j.parent) || j.offset.length !== 3 || !j.offset.every(Number.isFinite))
      throw Error('Invalid bone ' + name)
    if (j.parent !== reference[name].parent) throw Error('Invalid attachment ' + name)
    seen.add(name)
  }
  if (rig.bat.parent !== 'gripR' || rig.helmet.parent !== 'head' || rig.trophy.parent !== 'gripR')
    throw Error('Invalid attachment')
}
export const marker = (a: Action) =>
  Object.hasOwn(strokes, a)
    ? 'impact'
    : a.includes('delivery') || a === 'Ball release'
      ? 'release'
      : a.includes('atching')
        ? 'catch'
        : a === 'Throwing'
          ? 'throw'
          : a.includes('collection')
            ? 'collect'
            : a === 'Stumping' || a === 'Run-out attempt'
              ? 'break'
              : ''
export const contact = 60
export type Pose = Record<Bone, XYZ>
export function rest() {
  return Object.fromEntries(bones.map((k) => [k, [0, 0, 0]])) as Pose
}
const movementRates: Partial<Record<Action, number>> = {
  Walking: 8, Jogging: 12, Running: 15, Sprinting: 18,
  'Bowling run-up': 16, 'Player entrance': 9, 'Running collection': 14
}

export function sample(c: Config, a: Action, t: number, p: Pose, hand: 1 | -1 = 1) {
  if (!actions.includes(a) || !Number.isFinite(t)) throw Error('Invalid animation')
  for (const k of bones) p[k].fill(0)
  const b = flock[c.species],
    u = (t / 120) * b.tempo,
    s = Math.sin(u * 6),
    v = Math.sin(u * 3),
    g = b.gesture
  const hit = Math.exp(-(((t - contact) / 24) ** 2)),
    after = Math.tanh((t - contact) / 18)
  p.head[1] = v * (c.species === 'Owl' ? 0.58 : 0.15)
  p.head[0] = s * (c.species === 'Pigeon' ? 0.18 : 0.056)
  p.torso[0] = 0.033 * v
  p.beak[0] = 0.08 * Math.max(0, s)
  p.tail[0] = 0.13 * s
  p.fan[1] = v * 0.32
  p.crest[2] = s * 0.12
  p.wingL[2] = -0.18
  p.wingR[2] = 0.18
  p.elbowL[0] = p.elbowR[0] = -0.31
  const rate = movementRates[a]
  if (rate) {
    const stride = (Math.sin(u * rate) * rate) / 24
    p.legL[0] = stride
    p.legR[0] = -stride
    p.kneeR[0] = Math.max(0, stride)
    p.kneeL[0] = Math.max(0, -stride)
    p.wingL[0] = -stride
    p.wingR[0] = stride
    p.torso[0] = rate * 0.013
    p.pelvis[2] = stride * (c.species === 'Penguin' ? 0.36 : 0.08)
    if (a === 'Player entrance') p.wingR[2] = 2.4 + 0.45 * s
  }
  if (a === 'Turning') p.pelvis[1] = Math.PI * (1 + after)
  if (a === 'Stopping' || a === 'Recovery')
    p.torso[0] = ((a === 'Stopping' ? -0.42 : 0.76) * (1 - after)) / 2
  if (a === 'Batting stance' || Object.hasOwn(strokes, a)) {
    const [angle, lift, speed, y] = strokes[a === 'Batting stance' ? 'Straight drive' : (a as Stroke)]
    const stance = a === 'Batting stance'
    const block = a === 'Defensive block'
    const liftStart = stance ? 0 : ease((t - 5) / 38)
    const strike = stance ? 0 : ease((t - 43) / 17)
    const follow = stance ? 0 : ease((t - 60) / 45)
    const load = liftStart * (1 - strike)
    const finish = block ? 0.12 : 0.72 + speed * 0.025
    const yaw = angle / 85
    const lean = 0.27 + (0.55 - y) * (strike - follow * 0.7)
    p.torso[1] = hand * (-0.37 - load * 0.38 + strike * (0.38 + yaw * 0.29) + follow * yaw * 0.42)
    p.torso[0] = lean
    p.pelvis[2] = hand * (load * 0.18 - strike * 0.24 + follow * 0.09)
    p.legL[0] = 0.22 + (hand === 1 ? strike : load) * (block ? 0.15 : 0.34)
    p.legR[0] = 0.22 + (hand === -1 ? strike : load) * 0.31
    p.kneeL[0] = 0.27 + strike * Math.max(0, 0.65 - y)
    p.kneeR[0] = 0.27 + load * 0.29
    p.wingL[0] = p.wingR[0] = -0.65 - load * 0.52 - strike * 0.31 - follow * finish
    p.wingR[2] = -0.42
    p.wingL[2] = 0.41
    p.bat[0] = -0.88 + load * 1.5 - strike * 0.34 - follow * (finish + lift * 0.024)
    p.bat[2] = hand * (0.24 - load * 0.54 + strike * yaw * 0.59 + follow * yaw * 0.48)
  }
  if (a === 'Bowling stance') p.elbowR[0] = -1.7
  if (a.includes('delivery') || a === 'Ball release' || a === 'Follow-through' || a === 'Throwing') {
    const spin = a === 'Spin delivery',
      power = a === 'Medium delivery' ? 0.72 : c.species === 'Ostrich' ? 1.2 : 1
    p.wingR[0] = a === 'Follow-through' ? 4.85 : Math.PI + after * 2.55
    p.wingL[0] = -1.45 + after
    p.wingR[2] = spin ? 1.1 : a === 'Swing delivery' ? 0.58 : a === 'Throwing' ? 0.78 : 0.12
    p.elbowR[0] = spin ? -0.81 : 0
    p.torso[0] = (a === 'Follow-through' ? 0.69 : 0.16 + after * 0.35) * power
    p.torso[1] = after * (spin ? 0.62 : 0.42)
    const plant = ease((t - 22) / 38)
    const recover = ease((t - 65) / 45)
    p.legL[0] = 0.5 * plant - recover * 0.67
    p.kneeL[0] = 0.24 * plant
    p.legR[0] = -0.5 * plant + recover * 1.09
    p.kneeR[0] = 0.53 * recover
  }
  if (
    a === 'Wicketkeeping' ||
    a === 'Fielding ready' ||
    a.includes('collection') ||
    a === 'Stumping' ||
    a === 'Run-out attempt'
  ) {
    p.torso[0] = a === 'Wicketkeeping' ? 0.68 : a === 'Fielding ready' ? 0.39 : 0.44 + hit * 0.78
    p.legL[2] = -0.33
    p.legR[2] = 0.33
    p.wingL[0] = p.wingR[0] = a === 'Stumping' ? -1.3 : a === 'Run-out attempt' ? -0.98 : -0.38
  }
  if (a.includes('Diving') || a === 'Sliding stop') {
    p.pelvis[2] = a === 'Sliding stop' ? 0 : (a === 'Diving left' ? 1 : -1) * hit * 1.43
    p.pelvis[0] = a === 'Sliding stop' ? hit * 1.35 : 0
    p.wingL[0] = p.wingR[0] = -hit * 2.95
  }
  if (a.includes('atching')) {
    p.wingL[0] = p.wingR[0] = -hit * (a === 'Catching' ? 1.56 : 2.64)
    p.wingL[2] = hit * 0.4
    p.wingR[2] = -hit * 0.4
  }
  const j = reactions.indexOf(a as (typeof reactions)[number])
  if (j >= 0 && a !== 'Player entrance') {
    const down = j === 5 || j === 7
    p.head[0] = down ? 0.53 : -0.25
    p.torso[0] = down ? 0.18 + (j - 5) * 0.17 : -0.13
    p.wingR[2] = down ? 0.1 : 2.65 + g * 0.31 * s
    p.wingL[2] = down ? -0.1 : -[2.65, 2.24, 1.42, 0.62, 1.85, 0, 2.8, 0, 0, 2.94][j]! + v * 0.23
    p.torso[1] = down ? 0 : Math.sin(u * (j + 3)) * 0.34 * g
    p.beak[0] = down ? 0 : 0.35 + v * 0.18
  }
}
export class Mixer {
  pose = rest()
  private target = rest()
  private start = rest()
  private age = 0
  current: Action | undefined
  update(c: Config, a: Action, t: number, elapsed: number, hand: 1 | -1 = 1, locked = false) {
    sample(c, a, t, this.target, hand)
    if (a !== this.current) {
      for (const k of bones) for (let i = 0; i < 3; i++) this.start[k][i] = this.pose[k][i]!
      this.age = this.current ? 0 : 14
      this.current = a
    }
    this.age += Math.max(0, elapsed)
    const mix = locked ? 1 : ease(this.age / 14)
    if (locked) this.age = 14
    for (const k of bones)
      for (let i = 0; i < 3; i++)
        this.pose[k][i] = this.start[k][i]! * (1 - mix) + this.target[k][i]! * mix
    return this.pose
  }
}
