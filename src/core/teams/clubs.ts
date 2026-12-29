import type { Species, Action } from '../../characters/rig'
import { profiles, type Stat, type Player } from './players'

export interface KitColors {
  shirt: string
  accent: string
  helmet: string
  ink: string
}
export type Strip = 'Home' | 'Away'
export interface Franchise {
  id: string
  name: string
  species: Species
  primary: string
  secondary: string
  crest: string
  kits: Record<Strip, KitColors>
  squad: Player[]
  xi: string[]
  reserves: string[]
  captain: string
  deputy: string
  keeper: string
  ground: string
  style: string
  strength: string
  weakness: string
  presentation: {
    tempo: number
    entrance: Action
    wicket: Action
    boundary: Action
    victory: Action
    trophy: Action
  }
  intro: string
  celebration: string
  audio: Record<'anthem' | 'chant' | 'intro' | 'celebration', { text: string; status: 'pending' }>
}
const identities = [
  [
    'united',
    'H',
    'Pigeon United',
    'Pigeon',
    '2456cc',
    'ffffff',
    'Feather Arena',
    'Balanced all-rounders',
    'Adaptable runners',
    'Few specialists',
    'running',
    'pace',
    'Blue over the rooftops',
    'One sky, one stride',
    'Rooftop salute',
    'M9 23L43 32 75 12 63 43 35 58 17 49 36 45Z'
  ],
  [
    'challengers',
    'C',
    'Chicken Challengers',
    'Rooster',
    'ae163b',
    'ffc93b',
    'Golden Dunes Arena',
    'Aggressive batting',
    'Power hitting',
    'Running speed',
    'power',
    'running',
    'Red dawn rising',
    'Wake the sun, clear the rope',
    'Dawn jump',
    'M20 58L13 25 31 33 39 9 48 31 69 19 59 57Z'
  ],
  [
    'titans',
    'E',
    'Eagle Titans',
    'Eagle',
    '161728',
    'ffbb32',
    'Skycrest Arena',
    'Dominant fielding',
    'Aerial catches',
    'Ground recovery',
    'catching',
    'agility',
    'Above the cloud line',
    'High and hold, black and gold',
    'Summit sweep',
    'M5 17L34 27 40 19 47 27 75 17 58 41 47 39 40 64 32 39 22 41Z'
  ],
  [
    'strikers',
    'K',
    'Crow Strikers',
    'Crow',
    '7435c8',
    '140f26',
    'Neon Nest Stadium',
    'Tactical bowling',
    'Spin variation',
    'Batting power',
    'spin',
    'power',
    'Midnight turns',
    'Turn it twice, strike like night',
    'Midnight turn',
    'M11 49L37 12 65 18 49 29 70 33 42 45 24 65 31 43Z'
  ],
  [
    'dynamos',
    'D',
    'Duck Dynamos',
    'Duck',
    'ffd322',
    '102752',
    'Oceanview Oval',
    'Defensive cricket',
    'Shot control',
    'Acceleration',
    'control',
    'agility',
    'Ride the yellow tide',
    'Hold the line, ride the tide',
    'Ripple roll',
    'M8 39Q26 9 43 29T74 24Q63 62 38 46T8 54Z'
  ],
  [
    'rangers',
    'R',
    'Parrot Rangers',
    'Parrot',
    '008255',
    'ff8028',
    'Emerald Bowl',
    'Fast-paced cricket',
    'Quick singles',
    'Power hitting',
    'running',
    'power',
    'Emerald express',
    'Run one, steal two',
    'Canopy clap',
    'M12 51Q14 7 50 16L71 31 45 34Q65 46 47 64L37 40Z'
  ],
  [
    'guardians',
    'G',
    'Owl Guardians',
    'Owl',
    '673921',
    'd79752',
    'Neon Nest Stadium',
    'Precision cricket',
    'Timing and accuracy',
    'Movement speed',
    'timing',
    'running',
    'Watchers of dusk',
    'Eyes wide, time it right',
    'Moon watch',
    'M12 12L40 26 68 12 62 46 40 63 18 46ZM20 31L35 37 28 44ZM60 31L45 37 52 44Z'
  ],
  [
    'emperors',
    'P',
    'Peacock Emperors',
    'Peacock',
    '008187',
    '254bc2',
    'Royal Feather Dome',
    'Technical batting',
    'Shot placement',
    'Recovery',
    'control',
    'stamina',
    'Crown of the crease',
    'Fan out, find the gap',
    'Royal fan',
    'M40 65L8 29 22 19 34 40 29 12 51 12 46 40 58 19 72 29Z'
  ],
  [
    'warriors',
    'W',
    'Penguin Warriors',
    'Penguin',
    'f6fafc',
    '121827',
    'Frostwing Stadium',
    'Ground fielding',
    'Sliding stops',
    'Aerial catches',
    'agility',
    'catching',
    'Ice at our feet',
    'Slide low, stop the flow',
    'Glacier slide',
    'M8 55L25 24 36 37 48 11 71 55 40 45Z'
  ],
  [
    'royals',
    'F',
    'Flamingo Royals',
    'Flamingo',
    'ee4b94',
    'ffffff',
    'Oceanview Oval',
    'Accurate bowling',
    'Delivery precision',
    'Power hitting',
    'accuracy',
    'power',
    'Rose on the horizon',
    'Pink in flight, land it right',
    'Rose arch',
    'M22 63Q17 42 41 30T28 23L14 18Q53 -3 60 18T37 47L59 63Z'
  ],
  [
    'stars',
    'S',
    'Sparrow Superstars',
    'Sparrow',
    'c58d56',
    'fff0c9',
    'Feather Arena',
    'Agile cricket',
    'Acceleration',
    'Long throws',
    'agility',
    'throwing',
    'Small wings blazing',
    'Quick feet, bright stars',
    'Star burst',
    'M40 7L48 27 72 29 54 43 60 65 40 51 20 65 26 43 8 29 32 27Z'
  ],
  [
    'giants',
    'O',
    'Ostrich Giants',
    'Ostrich',
    'f26318',
    '252a35',
    'Golden Dunes Arena',
    'Fast bowling',
    'Pace and running',
    'Turning agility',
    'pace',
    'agility',
    'Thunder on the dunes',
    'Long stride, let it fly',
    'Dune stomp',
    'M9 54L42 11 32 38 68 15 43 62 47 41Z'
  ]
] as const satisfies readonly (readonly [
  string,
  string,
  string,
  Species,
  string,
  string,
  string,
  string,
  string,
  string,
  Stat,
  Stat,
  string,
  string,
  string,
  string
])[]
export function light(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255
}
function kit(shirt: string, accent: string): KitColors {
  return { shirt, accent, helmet: shirt, ink: light(shirt) > 0.55 ? '#091735' : '#ffffff' }
}
export const clubs: Franchise[] = identities.map(
  (
    [
      id,
      prefix,
      name,
      species,
      p,
      s,
      ground,
      style,
      strength,
      weakness,
      plus,
      minus,
      anthem,
      chant,
      celebration,
      symbol
    ],
    i
  ) => {
    const primary = '#' + p,
      secondary = '#' + s
    const squad = profiles(id, prefix, species, i, plus, minus)
    const ids = squad.map((p) => p.id)
    const home = kit(primary, secondary)
    const away = kit(light(primary) > 0.49 ? '#101936' : '#fff8e4', primary)
    const intro = anthem + ' · ' + ground
    const pending = (text: string) => ({ text, status: 'pending' as const })
    const crest =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 86"><path fill="' +
      primary +
      '" stroke="' +
      secondary +
      '" stroke-width="4" d="M40 3L76 13V45Q72 69 40 83Q8 69 4 45V13Z"/><path fill-rule="evenodd" fill="' +
      (Math.abs(light(primary) - light(secondary)) < 0.24 ? home.ink : secondary) +
      '" d="' +
      symbol +
      '"/></svg>'
    const presentation = {
      tempo: 0.9 + i * 0.02,
      entrance: 'Player entrance',
      wicket: 'Wicket',
      boundary: 'Boundary',
      victory: 'Victory',
      trophy: 'Trophy lifting'
    } as const
    return {
      presentation,
      id,
      name,
      species,
      primary,
      secondary,
      crest,
      kits: { Home: home, Away: away },
      squad,
      xi: ids.slice(0, 11),
      reserves: ids.slice(11),
      captain: ids[2]!,
      deputy: ids[6]!,
      keeper: ids[4]!,
      ground,
      style,
      strength,
      weakness,
      intro,
      celebration,
      audio: {
        anthem: pending(anthem),
        chant: pending(chant),
        intro: pending(intro),
        celebration: pending(celebration)
      }
    }
  }
)
export function club(id: string) {
  const c = clubs.find((c) => c.id === id)
  if (!c) throw Error('Unknown franchise')
  return c
}
export const players = new Map(clubs.flatMap((c) => c.squad.map((p) => [p.id, p] as const)))
export function player(id: string) {
  const p = players.get(id)
  if (!p) throw Error('Unknown player')
  return p
}
