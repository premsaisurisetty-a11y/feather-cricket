import { formats, type Format } from '../rules/competition'
import { surfaces, weatherTypes, type PitchProfile, type Weather } from '../environment'
import { venues } from '../venues'
import { clubs } from '../teams/clubs'
import { strokes } from '../practice'
import { deliveries } from '../delivery'
import { formations } from '../quick/field'
import type { Phase, QuickMatch } from '../quick/game'
import type { Seat } from '../local/input'
import type { Highlight } from '../../presentation/broadcast'

export const wireVersion = 1
export const socketPath = '/online'
export const maxPacketBytes = 4096
export const ticksPerSecond = 120
export const snapshotInterval = 6
export const inputLead = 36
export const inputLate = 48

export interface Settings {
  format: Format
  venue: string
  pitch: PitchProfile
  weather: Weather
  power: boolean
  assisted: boolean
}
export const defaultSettings: Settings = {
  format: 'Super Over', venue: 'feather-arena', pitch: 'Balanced', weather: 'Clear', power: false, assisted: true
}
export interface Member {
  team: string
  ready: boolean
  connected: boolean
  rematch: boolean
}
export type MatchAction =
  | { kind: 'toss'; choice: 'bat' | 'bowl' }
  | { kind: 'stroke' | 'delivery' | 'formation' | 'effort' | 'select'; value: number }
  | { kind: 'target' | 'steer'; x: number; z: number }
  | { kind: 'start' | 'release' | 'swing' | 'advance' |
      'left' | 'right' | 'up' | 'down' | 'run' | 'cancel' | 'dive' | 'catch' | 'throw' | 'end' | 'power' }
export type PlayCommand = {
  type: 'command'; match: string; seq: number; id: string; tick: number;
  phase: Phase; delivery: string; action: MatchAction
}
export type ClientMessage = { v: 1 } & (
  | { type: 'hello'; resume?: string }
  | { type: 'create' | 'queue' | 'configure'; settings: Settings }
  | { type: 'join'; code: string }
  | { type: 'cancelQueue' | 'leave' | 'resync' | 'rematch' }
  | { type: 'team'; team: string }
  | { type: 'ready'; value: boolean }
  | { type: 'ping'; id: number }
  | { type: 'replay'; match: string; clip: string }
  | PlayCommand
)

type Innings = QuickMatch['snapshot']['innings'][number]
export type WireCard = Pick<Innings, 'batting' | 'fielding' | 'score' | 'overs' | 'wickets' | 'runRate' | 'extras' | 'battingCard' | 'bowlingCard'>
export type Result = NonNullable<QuickMatch['snapshot']['result']>
export interface Snapshot {
  match: string
  tick: number
  seq: number
  epoch: number
  phase: Phase
  delivery: string
  batting: Seat
  toss: Seat
  advance: Seat
  paused: boolean
  reversed: boolean
  runs: number
  wickets: number
  overs: string
  target: number | null
  innings: number
  limit: number
  timing: { kind: 'release' | 'swing'; until: number } | null
  power: { charge: number; cooldown: number; active: boolean; uses: number }[]
  available: MatchAction['kind'][]
  own: { shot: number; delivery: number; effort: number; aim: { x: number; z: number } | null; selected: string; end: string; angle: number; formation: string }
  frame: number[]
  players: string[]
  velocity: [number, number, number] | null
  result: Result | null
}
export type Lobby = {
  mode: 'public' | 'private'
  code: string | null
  seat: Seat
  host: Seat
  settings: Settings
  members: [Member | null, Member | null]
  match: string | null
  graceMs: number | null
}
export type HighlightInfo = { id: string; labels: readonly Highlight[] }
export type ServerMessage = { v: 1 } & (
  | { type: 'session'; session: string; connection: string; token: string; seq: number; resumed: boolean }
  | { type: 'queue'; waiting: boolean }
  | { type: 'lobby'; lobby: Lobby | null }
  | { type: 'start'; match: string }
  | { type: 'snapshot'; state: Snapshot }
  | { type: 'ack'; id: string; seq: number; tick: number; accepted: boolean; reason?: string }
  | { type: 'event'; match: string; tick: number; text: string; boundary: number; wicket: boolean }
  | { type: 'card'; match: string; innings: WireCard[]; clips: HighlightInfo[] }
  | { type: 'clip'; match: string; clip: HighlightInfo & { players: readonly string[]; frames: number[] } }
  | { type: 'complete'; match: string; result: Result }
  | { type: 'pong'; id: number; tick: number | null }
  | { type: 'error'; code: string; message: string }
)

const phases: readonly Phase[] = ['Toss', 'Prepare', 'Run-up', 'Batting', 'Fielding', 'Review', 'Break', 'Result']
const n = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const int = (v: unknown, min: number, max: number): v is number => n(v, min, max) && Number.isInteger(v)
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const exact = (o: Record<string, unknown>, keys: string[]) => Object.keys(o).every((key) => keys.includes(key)) &&
  keys.every((key) => Object.hasOwn(o, key))
const token = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v)
const id = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v)
const matchId = (v: unknown): v is string => typeof v === 'string' && /^online-[a-z0-9-]{36}$/.test(v)
const deliveryId = (v: unknown): v is string => typeof v === 'string' && (v === '' || /^online-[a-z0-9-]{36}\/i\d+\/d\d+$/.test(v))
export function validSettings(v: unknown): v is Settings {
  return object(v) && exact(v, ['format', 'venue', 'pitch', 'weather', 'power', 'assisted']) &&
    typeof v.format === 'string' && Object.hasOwn(formats, v.format) &&
    typeof v.pitch === 'string' && Object.hasOwn(surfaces, v.pitch) &&
    weatherTypes.some((w) => w === v.weather) && venues.some((venue) => venue.id === v.venue) &&
    typeof v.power === 'boolean' && typeof v.assisted === 'boolean'
}
const simple = new Set(['start', 'release', 'swing', 'advance', 'left', 'right', 'up', 'down',
  'run', 'cancel', 'dive', 'catch', 'throw', 'end', 'power'])
function validAction(a: unknown): a is MatchAction {
  if (!object(a) || typeof a.kind !== 'string') return false
  if (simple.has(a.kind)) return exact(a, ['kind'])
  if (a.kind === 'toss') return exact(a, ['kind', 'choice']) && (a.choice === 'bat' || a.choice === 'bowl')
  if (a.kind === 'target' || a.kind === 'steer')
    return exact(a, ['kind', 'x', 'z']) && (a.kind === 'target'
      ? n(a.x, -1.25, 1.25) && n(a.z, -9.5, -1)
      : n(a.x, -1, 1) && n(a.z, -1, 1))
  if (!exact(a, ['kind', 'value'])) return false
  switch (a.kind) {
    case 'stroke': return int(a.value, 0, Object.keys(strokes).length - 1)
    case 'delivery': return int(a.value, 0, deliveries.length - 1)
    case 'formation': return int(a.value, 0, Object.keys(formations).length - 1)
    case 'select': return int(a.value, 0, 10)
    case 'effort': return n(a.value, 0, 1.18)
    default: return false
  }
}
export type Decode = { message: ClientMessage } | { error: 'malformed' | 'version' | 'oversized' }
export function decodeClient(text: string, bytes: number): Decode {
  if (bytes > maxPacketBytes) return { error: 'oversized' }
  let m: unknown
  try { m = JSON.parse(text) } catch { return { error: 'malformed' } }
  if (!object(m) || typeof m.type !== 'string') return { error: 'malformed' }
  if (m.v !== wireVersion) return { error: 'version' }
  const has = (...keys: string[]) => exact(m, ['v', 'type', ...keys])
  let valid = false
  switch (m.type) {
    case 'hello': valid = has() || (has('resume') && token(m.resume)); break
    case 'create':
    case 'queue':
    case 'configure': valid = has('settings') && validSettings(m.settings); break
    case 'join': valid = has('code') && typeof m.code === 'string' && /^[A-Z2-9]{8}$/.test(m.code); break
    case 'cancelQueue':
    case 'leave':
    case 'resync':
    case 'rematch': valid = has(); break
    case 'team': valid = has('team') && clubs.some((club) => club.id === m.team); break
    case 'ready': valid = has('value') && typeof m.value === 'boolean'; break
    case 'ping': valid = has('id') && int(m.id, 0, 2 ** 31 - 1); break
    case 'replay': valid = has('match', 'clip') && matchId(m.match) && deliveryId(m.clip) && m.clip !== ''; break
    case 'command':
      valid = has('match', 'seq', 'id', 'tick', 'phase', 'delivery', 'action') && matchId(m.match) &&
        int(m.seq, 1, 2 ** 31 - 1) && id(m.id) && int(m.tick, 0, 2 ** 31 - 1) &&
        phases.some((phase) => phase === m.phase) && deliveryId(m.delivery) && validAction(m.action)
  }
  return valid ? { message: m as ClientMessage } : { error: 'malformed' }
}
