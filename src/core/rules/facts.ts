import { check, integer } from './competition'
export type End = 'striker' | 'nonStriker'
type Line = 'leg' | 'inline' | 'off'
export type Event = { tick: number } & (
  | { kind: 'bat' | 'ground' | 'attempt' | 'run' | 'dead' | 'penalty' }
  | { kind: 'body'; part: 'pad' | 'body'; shot: boolean; avoiding: boolean }
  | { kind: 'lbw'; pitch: Line | 'full'; impact: Line; hits: boolean }
  | { kind: 'boundary'; crossed?: boolean }
  | { kind: 'throw'; crossed: boolean }
  | { kind: 'catch'; controlled: boolean; fair: boolean; fielder?: string }
  | { kind: 'grounded'; end: End; safe: boolean }
  | {
      kind: 'break'
      fielder?: string
      end: End
      by: 'ball' | 'keeper' | 'fielder' | 'batter'
      fair: boolean
      phase: 'stroke' | 'firstRun' | 'later'
      crossed: boolean
    }
)
export interface Context {
  matchId: string
  inningsId: string
  deliveryId: string
  sequence: number
  striker: string
  nonStriker: string
  bowler: string
  freeHit: boolean
}
export interface DeliveryFacts extends Context {
  release: { tick: number; frontFoot: boolean; noBall: boolean; wide: boolean; outside: number; spin?: boolean }
  events: Event[]
}
export type Evidence = Pick<DeliveryFacts, 'release' | 'events'>
// Feed measured observations only. A wicket collision needs an end and cause;
// a drill label such as "Stumps" cannot establish any of these facts.
export function fromPhysics(context: Context, evidence: Evidence): DeliveryFacts {
  return structuredClone({ ...context, release: evidence.release, events: evidence.events })
}
const order = [
  'dead',
  'ground',
  'bat',
  'body',
  'grounded',
  'attempt',
  'throw',
  'penalty',
  'break',
  'catch',
  'lbw',
  'boundary',
  'run'
]
const lines = ['inline', 'leg', 'off']
function flags(...values: boolean[]) {
  check(
    values.every((v) => typeof v === 'boolean'),
    'Invalid flag'
  )
}
export function validate(f: DeliveryFacts, c: Context) {
  for (const key of Object.keys(c) as (keyof Context)[])
    check(c[key] === f[key], 'Stale or mismatched delivery')
  const r = f.release
  check(integer(r.tick) && integer(r.outside, 9), 'Invalid release')
  flags(r.noBall, r.frontFoot, r.wide)
  if (r.spin !== undefined) flags(r.spin)
  check(Array.isArray(f.events) && f.events.length <= 256, 'Invalid timeline')
  let previous = r.tick
  const seen = new Set<string>()
  for (const e of f.events) {
    check(order.includes(e.kind) && integer(e.tick) && e.tick >= previous, 'Invalid event order')
    previous = e.tick
    if (!['ground', 'grounded', 'attempt', 'run', 'break', 'catch', 'throw'].includes(e.kind)) {
      check(!seen.has(e.kind), 'Duplicate evidence')
      seen.add(e.kind)
    }
    if (e.kind === 'body') {
      check(['body', 'pad'].includes(e.part), 'Invalid contact')
      flags(e.shot, e.avoiding)
    }
    if (e.kind === 'lbw') {
      check([...lines, 'full'].includes(e.pitch) && lines.includes(e.impact), 'Invalid projection')
      flags(e.hits)
    }
    if (e.kind === 'throw') flags(e.crossed)
    if (e.kind === 'boundary' && e.crossed !== undefined) flags(e.crossed)
    if (e.kind === 'catch') flags(e.controlled, e.fair)
    if ((e.kind === 'catch' || e.kind === 'break') && e.fielder !== undefined)
      check(typeof e.fielder === 'string' && e.fielder.trim(), 'Invalid fielder ID')
    if (e.kind === 'break' || e.kind === 'grounded') {
      check(['striker', 'nonStriker'].includes(e.end), 'Invalid end')
      if (e.kind === 'grounded') flags(e.safe)
      else {
        check(
          ['ball', 'keeper', 'fielder', 'batter'].includes(e.by) &&
            ['stroke', 'firstRun', 'later'].includes(e.phase),
          'Invalid break'
        )
        flags(e.fair, e.crossed)
      }
    }
  }
  check(seen.has('dead'), 'Unfinished delivery')
  const rank = (e: Event) =>
    e.kind === 'break' && e.by !== 'ball' ? order.indexOf('catch') + 0.5 : order.indexOf(e.kind)
  return [...f.events].sort((a, b) => a.tick - b.tick || rank(a) - rank(b))
}
