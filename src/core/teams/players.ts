import type { Species } from '../../characters/rig'
import { clamp, standard } from '../delivery'
export const roles = [
  'Opening batter',
  'Top-order batter',
  'Middle-order batter',
  'Finisher',
  'Wicketkeeper',
  'All-rounder',
  'Fast bowler',
  'Swing bowler',
  'Spin bowler'
] as const
export type Role = (typeof roles)[number]
export const attributes = [
  'power',
  'timing',
  'control',
  'defence',
  'pace',
  'accuracy',
  'swing',
  'spin',
  'catching',
  'throwing',
  'running',
  'agility',
  'stamina',
  'reaction',
  'composure'
] as const
export type Stat = (typeof attributes)[number]
export type Ratings = Record<Stat, number>
export interface Player {
  id: string
  name: string
  team: string
  species: Species
  number: number
  role: Role
  bat: 'Left' | 'Right'
  arm: 'Left' | 'Right'
  style: string
  experience: number
  form: number
  confidence: number
  ratings: Ratings
}
const order = [0, 0, 1, 2, 4, 3, 5, 6, 7, 8, 6, 1, 5, 8, 4]
const given =
  'Arlo Nima Juno Kavi Miro Luma Oren Mira Tavi Rhea Zeke Nyla Sora Teo Isha Pax Sol Uma Rio Kira Veda Elio Dax Cleo Remy Quin'.split(
    ' '
  )
const families =
  'Kest Moor Finch Ashdown Quill Rill Vale Nettle Reed Flint Bower Tarn Fen Drift Frost Pike Sunfall Brook Thorn Gale Bramble Crest Sage Moss Vane Ember Wren Shade Coast Rain Lodge Skye'.split(
    ' '
  )
export function profiles(
  team: string,
  prefix: string,
  species: Species,
  index: number,
  plus: Stat,
  minus: Stat
): Player[] {
  return order.map((n, i) => {
    const role = roles[n]!
    let seed = 1 + index * 101 + i * 37
    const roll = (span: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor((seed / 4294967296) * span)
    }
    const base = [n < 5 ? 79 : n === 5 ? 73 : 52, n >= 6 ? 79 : n === 5 ? 72 : 45, 70]
    const speciality: Stat[] = [
      'timing',
      'timing',
      'defence',
      'power',
      'catching',
      'composure',
      'pace',
      'swing',
      'spin'
    ]
    const ratings = Object.fromEntries(
      attributes.map((key, k) => {
        let value = base[k < 4 ? 0 : k < 8 ? 1 : 2]! + roll(17) - 8
        if (k === 4) value = ([48, 45, 49, 56, 39, 71, 88, 79, 49][n] ?? 60) + roll(9) - 4
        if (k === 6 || k === 7) value -= n === 6 || (n === 7 && k === 7) || (n === 8 && k === 6) ? 19 : 0
        value += key === speciality[n] ? 7 : 0
        value += key === plus ? 8 : key === minus ? -7 : 0
        if (species === 'Ostrich' && key === 'running') value += 5
        return [key, clamp(value, 1, 100)]
      })
    ) as Ratings
    const serial = index * 15 + i
    return {
      id: prefix + '-' + String(i + 1).padStart(2, '0'),
      team,
      species,
      role,
      ratings,
      name: given[(serial * 7) % given.length] + ' ' + families[(serial * 13) % families.length],
      number: 1 + ((index * 5 + i * 7) % 97),
      bat: roll(4) ? 'Right' : 'Left',
      arm: roll(5) ? 'Right' : 'Left',
      style:
        n === 8
          ? 'Wrist spin'
          : n === 6
            ? 'Fast seam'
            : n === 7
              ? 'Swing'
              : n === 5
                ? 'Medium pace'
                : 'Part-time off-spin',
      experience: 30 + roll(68),
      form: 48 + roll(49),
      confidence: 50 + roll(48)
    }
  })
}
export function canBowl(p: Player) {
  return p.role === 'All-rounder' || p.role.endsWith('bowler')
}
export function effect(x = 70) {
  return clamp((x - 70) / 30, -1, 1)
}
export function batting(r: Ratings) {
  return {
    strength: 1 + 0.065 * effect(r.power),
    control: 1 + 0.09 * effect(r.control),
    window: 12 + Math.round(effect(r.timing) * 2),
    block: 1 + 0.1 * effect(r.defence)
  }
}
export function bowling(r: Ratings) {
  return {
    ...standard,
    pace: 1 + 0.065 * effect(r.pace),
    accuracy: 0.9 + 0.08 * effect(r.accuracy),
    swing: 1 + 0.14 * effect(r.swing),
    spin: 1 + 0.14 * effect(r.spin),
    recovery: 3 + effect(r.stamina),
    composure: 0.9 + 0.07 * effect(r.composure)
  }
}
export function averages(xi: Player[]) {
  const mean = (keys: Stat[], list = xi) =>
    Math.round(
      list.reduce((sum, p) => sum + keys.reduce((n, k) => n + p.ratings[k], 0), 0) /
        list.length /
        keys.length
    )
  return {
    Bat: mean(['power', 'timing', 'control', 'defence']),
    Bowl: mean(['pace', 'accuracy', 'swing', 'spin'], xi.filter(canBowl)),
    Field: mean(['catching', 'throwing', 'agility', 'reaction'])
  }
}
