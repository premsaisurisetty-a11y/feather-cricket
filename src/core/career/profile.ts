import { species, type Species, type Config } from '../../characters/rig'
import { check, integer } from '../rules/competition'
import { club, player } from '../teams/clubs'
import { lineup, roster } from '../teams/lineup'
import { attributes, roles, type Ratings, type Role, type Player } from '../teams/players'

export const palettes = ['#879ac2', '#f0f0ea', '#c67945', '#3e536c', '#f6859b', '#61ad85', '#d4ac61'] as const
export const eyes = ['#2c241f', '#d2a459', '#3a9485', '#626eb8'] as const
export const bills = ['#cf8b46', '#f2b872', '#6f523b', '#d57974'] as const
export const sizes = [0.92, 1, 1.08] as const
export const celebrations = ['Boundary', 'Victory', 'Player entrance', 'Wicket'] as const
export const styles = ['Fast seam', 'Swing', 'Medium pace', 'Off-spin', 'Wrist spin'] as const
export type Appearance = {
  species: Species
  feather: string
  pattern: 'stripe' | 'plain'
  eyes: string
  beak: string
  scale: number
  celebration: (typeof celebrations)[number]
}
export type Creator = {
  name: string
  team: string
  appearance: Appearance
  number: number
  bat: Player['bat']
  style: (typeof styles)[number]
  role: Role
}
export const startingAppearance: Appearance = {
  species: 'Pigeon', feather: palettes[0], pattern: 'stripe', eyes: eyes[0],
  beak: bills[0], scale: 1, celebration: 'Victory'
}
export interface CareerEntry {
  player: Player
  replaces: string
  captain: boolean
}
export function validateAppearance(a: Appearance) {
  check(a && species.includes(a.species) && palettes.includes(a.feather as typeof palettes[number]) &&
    eyes.includes(a.eyes as typeof eyes[number]) && bills.includes(a.beak as typeof bills[number]) &&
    sizes.includes(a.scale as typeof sizes[number]) && celebrations.includes(a.celebration) &&
    (a.pattern === 'stripe' || a.pattern === 'plain'), 'Invalid appearance')
}
export function validateCreator(input: Creator) {
  check(typeof input.name === 'string' && /^[\p{L}\p{M}\p{N} '\u2019-]{2,24}$/u.test(input.name.trim()),
    'Use 2–24 letters, numbers, spaces or name punctuation')
  validateAppearance(input.appearance)
  check(roles.includes(input.role) && styles.includes(input.style) && ['Left', 'Right'].includes(input.bat) &&
    integer(input.number, 99) && input.number > 0, 'Invalid playing profile')
  club(input.team)
}
export function entryLineup(entry: CareerEntry, formatOrder = false) {
  const c = club(entry.player.team)
  const xi = lineup(c)
  check(xi.order.includes(entry.replaces) && ![xi.captain, xi.deputy].includes(entry.replaces),
    'Career player must take an available roster slot')
  check(/^career-[a-z0-9-]{1,80}$/.test(entry.player.id) && species.includes(entry.player.species) &&
    typeof entry.player.name === 'string' && /^[\p{L}\p{M}\p{N} '’-]{2,24}$/u.test(entry.player.name) &&
    ['Left', 'Right'].includes(entry.player.bat) && ['Left', 'Right'].includes(entry.player.arm) &&
    typeof entry.captain === 'boolean' && integer(entry.player.number, 99) && entry.player.number > 0 &&
    roles.includes(entry.player.role) && attributes.every((key) => integer(entry.player.ratings[key], 100) &&
    entry.player.ratings[key] > 0) && styles.includes(entry.player.style as typeof styles[number]),
    'Invalid career player')
  check((entry.player.role === 'Wicketkeeper') === (entry.replaces === xi.keeper),
    'Keep the designated wicketkeeper slot filled')
  check(xi.order.filter((id) => id !== entry.replaces).every((id) => player(id).number !== entry.player.number),
    'That jersey number is already in the starting XI')
  xi.order = xi.order.map((id) => id === entry.replaces ? entry.player.id : id)
  if (entry.player.role === 'Wicketkeeper') xi.keeper = entry.player.id
  if (entry.captain) xi.captain = entry.player.id
  if (formatOrder && entry.player.role !== 'Wicketkeeper')
    xi.order = [entry.player.id, ...xi.order.filter((id) => id !== entry.player.id)]
  roster(xi, entry.player)
  return xi
}
export function createEntry(id: string, input: Creator): CareerEntry {
  validateCreator(input)
  const c = club(input.team)
  const candidates = c.xi.filter((id) => ![c.captain, c.deputy, c.keeper].includes(id))
  const role = input.role
  const replaces = role === 'Wicketkeeper' ? c.keeper :
    candidates.find((id) => player(id).role === role) ??
    candidates.find((id) => role === 'All-rounder' || role.endsWith('bowler')
      ? player(id).role.endsWith('bowler') : player(id).role.endsWith('batter'))!
  const baseline = player(replaces).ratings
  const ratings = Object.fromEntries(attributes.map((key) => [key, Math.max(30, Math.min(72, baseline[key] - 8))])) as Ratings
  const entry = {
    player: { id, name: input.name.trim(), team: c.id, species: input.appearance.species, number: input.number,
      bat: input.bat, arm: input.bat, role, style: input.style, experience: 20, form: 60, confidence: 60, ratings },
    replaces, captain: false
  }
  entryLineup(entry)
  return entry
}

export type CosmeticSlot = 'body' | 'headwear' | 'eyes' | 'wings' | 'bat' | 'gloves' | 'pads' | 'shoes' | 'celebration'
export const cosmetics = {
  'sunset-jersey': { name: 'Sunset jersey', slot: 'body', cost: 8 },
  'royal-helmet': { name: 'Royal helmet', slot: 'headwear', cost: 12 },
  'amber-shades': { name: 'Amber sunglasses', slot: 'eyes', cost: 9 },
  'silver-wings': { name: 'Silver wing stripes', slot: 'wings', cost: 10 },
  'ember-bat': { name: 'Ember bat', slot: 'bat', cost: 9 },
  'mint-gloves': { name: 'Mint gloves', slot: 'gloves', cost: 8 },
  'navy-pads': { name: 'Navy pads', slot: 'pads', cost: 8 },
  'gold-shoes': { name: 'Gold shoes', slot: 'shoes', cost: 8 },
  'victory-lap': { name: 'Trophy celebration', slot: 'celebration', cost: 15 },
  'summit-pass': { name: 'Skycrest career venue pass', slot: null, cost: 18 },
  'rookie-card': { name: 'Rookie player card', slot: null, cost: 6 },
  'career-trophy': { name: 'Golden career trophy', slot: null, cost: 24 }
} as const
export type Cosmetic = keyof typeof cosmetics
export type Equipment = Partial<Record<CosmeticSlot, Cosmetic>>
export function fits(species: Species, item: Cosmetic) {
  // The close-fitting temporary glasses clip the peacock crest and eagle brows.
  return item !== 'amber-shades' || (species !== 'Peacock' && species !== 'Eagle')
}
export function validateEquipment(a: Appearance, inventory: Cosmetic[], equipped: Equipment) {
  check(new Set(inventory).size === inventory.length && inventory.every((id) => Object.hasOwn(cosmetics, id)),
    'Unknown or duplicate inventory item')
  for (const [slot, id] of Object.entries(equipped))
    check(inventory.includes(id) && cosmetics[id].slot === slot && fits(a.species, id), 'Incompatible equipment')
}
export function dress(a: Appearance, e: Equipment): Partial<Config> {
  return {
    ...a,
    ...(e.body ? { jersey: '#c74b36' } : {}),
    ...(e.headwear ? { helmet: '#584bbe' } : {}),
    ...(e.eyes ? { sunglasses: '#d6a453' } : {}),
    ...(e.wings ? { pattern: 'stripe' as const, wingAccent: '#e2e8ed' } : {}),
    ...(e.bat ? { batTint: '#c5653c' } : {}),
    ...(e.gloves ? { gloveTint: '#89e1b0' } : {}),
    ...(e.pads ? { padTint: '#344572' } : {}),
    ...(e.shoes ? { shoeTint: '#e1ad51' } : {}),
    ...(e.celebration ? { celebration: 'Trophy lifting' as const } : {})
  }
}
