import { axes, calm, validateConditions, type Boundary, type Conditions } from './environment'
import { clubs } from './teams/clubs'
export type Architecture =
  'flagship' | 'alpine' | 'desert' | 'metro' | 'tropical' | 'coastal' | 'summit' | 'royal'
export type Camera = 'Pitch' | 'Bowler' | 'Batter' | 'Field' | 'Aerial' | 'Boundary'
export type BroadcastCamera =
  Camera | 'Behind wicket' | 'Ball follow' | 'Player' | 'Celebration' | 'Trophy'
export interface CameraAnchor {
  angle: number
  elevation: number
  radius: number
  target: number
  height: number
}
export const cameraNames: readonly Camera[] = [
  'Pitch',
  'Bowler',
  'Batter',
  'Field',
  'Aerial',
  'Boundary'
]
export interface Venue {
  id: string
  name: string
  description: string
  architecture: Architecture
  boundary: Boundary
  home: string[]
  time: 'Day' | 'Evening' | 'Night'
  conditions: Conditions
  colors: {
    sky: string
    horizon: string
    structure: string
    trim: string
    grass: [string, string]
    pitch: string
  }
  crowd: number
  cameras: Record<Camera, CameraAnchor>
  presets: typeof qualityPresets
}
export const qualityPresets = {
  Low: { sectors: 28, crowd: 0.45, detail: 1 },
  Standard: { sectors: 36, crowd: 0.8, detail: 2 },
  High: { sectors: 44, crowd: 1, detail: 3 }
} as const
function venue(
  id: string,
  name: string,
  description: string,
  architecture: Architecture,
  boundary: Boundary,
  time: Venue['time'],
  weather: Partial<Conditions>,
  colors: Venue['colors'],
  crowd: number
): Venue {
  const size = axes(boundary)
  const wide = Math.max(size.x, size.z)
  return {
    id,
    name,
    description,
    architecture,
    boundary,
    time,
    colors,
    crowd,
    presets: qualityPresets,
    home: clubs.filter((c) => c.ground === name).map((c) => c.id),
    conditions: { ...calm, ...weather },
    cameras: {
      Pitch: { angle: 0, elevation: 0.056, radius: 15.7, target: 0, height: 0.95 },
      Bowler: { angle: Math.PI - 0.14, elevation: 0.14, radius: 17, target: 0, height: 1.2 },
      Batter: { angle: 0.17, elevation: 0.13, radius: 15, target: -1, height: 1.3 },
      Field: { angle: 1.13, elevation: 0.86, radius: wide + 0.5, target: 0, height: 0 },
      Aerial: { angle: 0.81, elevation: 1.03, radius: wide * 1.75, target: 0, height: 0 },
      Boundary: {
        angle: -1.12,
        elevation: 0.12,
        radius: Math.min(size.x, size.z) - 5,
        target: 0,
        height: 1.9
      }
    }
  }
}
export const venues: readonly Venue[] = [
  venue(
    'feather-arena',
    'Feather Arena',
    'Twin-tier grandstands and a modern pavilion.',
    'flagship',
    57,
    'Day',
    {},
    {
      sky: '#1792ef',
      horizon: '#c9f4fd',
      structure: '#204678',
      trim: '#ffd358',
      grass: ['#23923f', '#40a94d'],
      pitch: '#e5bd7d'
    },
    0.91
  ),
  venue(
    'frostwing',
    'Frostwing Stadium',
    'Covered stands below snowy peaks.',
    'alpine',
    { x: 59, z: 64 },
    'Day',
    { weather: 'Overcast' },
    {
      sky: '#5c97c3',
      horizon: '#d9ebf6',
      structure: '#365d80',
      trim: '#b4ebf8',
      grass: ['#43865d', '#5a9a69'],
      pitch: '#dbca9b'
    },
    0.73
  ),
  venue(
    'golden-dunes',
    'Golden Dunes Arena',
    'Sandstone arches under a desert sunset.',
    'desert',
    { x: 64, z: 59 },
    'Evening',
    { pitch: 'Dry', weather: 'Hazy', rolling: 5.7, grip: 0.85 },
    {
      sky: '#b96c75',
      horizon: '#ffce79',
      structure: '#865c3c',
      trim: '#ffd78c',
      grass: ['#7c923a', '#95a34c'],
      pitch: '#ecb269'
    },
    0.74
  ),
  venue(
    'neon-nest',
    'Neon Nest Stadium',
    'City towers, illuminated roof ribs and digital boards.',
    'metro',
    { x: 58, z: 66 },
    'Night',
    { pitch: 'Fast', rolling: 4.1 },
    {
      sky: '#101a48',
      horizon: '#4d3b73',
      structure: '#22274c',
      trim: '#fa62db',
      grass: ['#21725b', '#297f69'],
      pitch: '#c8c4ab'
    },
    0.94
  ),
  venue(
    'emerald-bowl',
    'Emerald Bowl',
    'Open pavilions ringed by tropical hills and palms.',
    'tropical',
    { x: 61, z: 56 },
    'Day',
    { pitch: 'Green', weather: 'Cloudy', rolling: 5.1 },
    {
      sky: '#288fcc',
      horizon: '#cef1dc',
      structure: '#295d49',
      trim: '#e3be68',
      grass: ['#32933a', '#49ac4d'],
      pitch: '#c5ba80'
    },
    0.83
  ),
  venue(
    'oceanview',
    'Oceanview Oval',
    'A low seaward stand opens on the coast.',
    'coastal',
    { x: 67, z: 60 },
    'Day',
    { weather: 'Windy', wind: { direction: 82, speed: 6, gust: 2 } },
    {
      sky: '#2889d1',
      horizon: '#c8edfa',
      structure: '#294c68',
      trim: '#68d8e4',
      grass: ['#278842', '#40a150'],
      pitch: '#dcca8c'
    },
    0.79
  ),
  venue(
    'skycrest',
    'Skycrest Arena',
    'An elevated ground set among rugged ridgelines.',
    'summit',
    { x: 63, z: 65 },
    'Day',
    { pitch: 'High bounce', altitude: 1900, wind: { direction: 168, speed: 2, gust: 0.8 } },
    {
      sky: '#5677b6',
      horizon: '#f1dbee',
      structure: '#3d506b',
      trim: '#e7b596',
      grass: ['#3c7946', '#568951'],
      pitch: '#d2b380'
    },
    0.7
  ),
  venue(
    'royal-dome',
    'Royal Feather Dome',
    'A golden roof crown surrounds the championship podium.',
    'royal',
    { x: 62, z: 68 },
    'Evening',
    { pitch: 'Low bounce', rolling: 4.8 },
    {
      sky: '#493f83',
      horizon: '#edbca4',
      structure: '#413368',
      trim: '#f3cf77',
      grass: ['#377947', '#4c9457'],
      pitch: '#e0be92'
    },
    0.98
  )
]
export const flagship = venues[0]!
export function getVenue(id: string) {
  const value = venues.find((v) => v.id === id)
  if (!value) throw Error('Unknown stadium')
  return value
}
export function validateVenues() {
  if (
    new Set(venues.map((v) => v.id)).size !== 8 ||
    new Set(venues.map((v) => v.name)).size !== 8 ||
    clubs.some((c) => !venues.some((v) => v.name === c.ground && v.home.includes(c.id)))
  )
    throw Error('Invalid stadium catalogue')
  for (const venue of venues) {
    const { x, z } = axes(venue.boundary)
    if (
      ![x, z].every((n) => n >= 48 && n <= 75) ||
      !(venue.crowd > 0 && venue.crowd <= 1) ||
      !cameraNames.every((key) => Object.values(venue.cameras[key]).every(Number.isFinite))
    )
      throw Error('Invalid stadium dimensions')
    validateConditions(venue.conditions)
  }
}
validateVenues()
