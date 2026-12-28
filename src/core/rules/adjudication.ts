import { check, fieldLimit, type CompetitionRules } from './competition'
import { validate, type Context, type DeliveryFacts, type End, type Event } from './facts'

export type Dismissal = 'bowled' | 'caught' | 'lbw' | 'stumped' | 'hitWicket' | 'runOut'
export type Wicket = { kind: Dismissal; player: string; bowlerCredit: boolean }
export const extras = () => ({ wide: 0, noBall: 0, bye: 0, legBye: 0, penalty: 0 })
export type Extras = ReturnType<typeof extras>
export const sumExtras = (x: Extras) => x.wide + x.noBall + x.bye + x.legBye + x.penalty
type Body = Extract<Event, { kind: 'body' }>
function resolveExtras(runs: number, bat: boolean, body: Body | undefined, wide: boolean, x: Extras) {
  if (bat) return runs
  if (wide) x.wide += runs
  else if (body) x.legBye = runs
  else x.bye = runs
  return 0
}

function dismissal(
  e: Event,
  restricted: boolean,
  wide: boolean,
  bat: boolean,
  body: Body | undefined,
  grounded: boolean,
  safe: Partial<Record<End, boolean>>,
  attempt: boolean,
  fielded: boolean,
  padFirst: boolean
): Dismissal | undefined {
  if (e.kind === 'break' && e.fair) {
    if (e.by === 'keeper' || e.by === 'fielder') {
      if (safe[e.end] !== false) return
      if (e.by === 'keeper' && e.end === 'striker' && !attempt && !fielded) {
        if (!restricted) return 'stumped'
        return
      }
      return 'runOut'
    }
    if (restricted || e.end !== 'striker' || fielded) return
    if (e.by === 'ball' && !wide) return 'bowled'
    if (e.by === 'batter' && e.phase !== 'later') return 'hitWicket'
  }
  if (restricted || wide) return
  if (e.kind === 'catch' && bat && !grounded && e.controlled && e.fair) return 'caught'
  if (
    e.kind === 'lbw' &&
    body &&
    padFirst &&
    e.pitch !== 'leg' &&
    e.hits &&
    (e.impact === 'inline' || (e.impact === 'off' && !body.shot))
  )
    return 'lbw'
}
export interface Decision {
  legal: boolean
  freeHit: boolean
  runs: number
  bat: number
  extras: Extras
  endsSwapped: boolean
  boundary: 0 | 4 | 6
  wicket: Wicket | null
  deadTick: number
}
export function adjudicate(
  f: DeliveryFacts,
  c: Context,
  r: CompetitionRules,
  balls: number,
  needed = Infinity
): Decision {
  const timeline = validate(f, c)
  const dead = timeline.find((e) => e.kind === 'dead')!
  if (dead.tick === f.release.tick)
    return {
      legal: false,
      freeHit: f.freeHit,
      runs: 0,
      bat: 0,
      extras: extras(),
      endsSwapped: false,
      boundary: 0,
      wicket: null,
      deadTick: dead.tick
    }
  const events = timeline.filter((e) => e.tick < dead.tick)
  const noBall = f.release.noBall || f.release.frontFoot || f.release.outside > fieldLimit(r, balls)
  const wide = !noBall && f.release.wide && !events.some((e) => e.kind === 'bat' || e.kind === 'body')
  const restricted = noBall || f.freeHit
  const legal = !noBall && !wide
  const x = extras()
  if (noBall) x.noBall = r.noBall
  if (wide) x.wide = r.wide
  let bat = false,
    ground = false,
    attempt = false,
    fielded = false
  let padFirst = false
  let body: Body | undefined
  let safe: Partial<Record<End, boolean>> = {}
  let throwAt: number | undefined
  let runs = 0,
    turns = 0,
    boundary: 0 | 4 | 6 = 0
  let wicket: Wicket | null = null
  let deadTick = dead.tick
  const eligible = () => bat || !body || body.shot || body.avoiding
  // A fair catch cancels provisional runs. The release penalty can win immediately.
  if (sumExtras(x) >= needed) deadTick = f.release.tick
  else
    for (const [i, e] of events.entries()) {
      const kind = dismissal(
        e,
        restricted,
        wide,
        bat,
        body,
        ground,
        safe,
        attempt,
        fielded || runs > 0,
        padFirst
      )
      if (kind) {
        let player = c.striker
        if (kind === 'runOut' && e.kind === 'break') {
          check(!e.crossed || attempt, 'Crossing without attempt')
          if (e.crossed) turns++
          const strikerEnd = turns % 2 ? c.nonStriker : c.striker
          const other = turns % 2 ? c.striker : c.nonStriker
          player = e.end === 'striker' ? strikerEnd : other
        } else {
          runs = turns = 0
        }
        wicket = { kind, player, bowlerCredit: kind !== 'runOut' }
        deadTick = e.tick
        break
      }
      switch (e.kind) {
        case 'bat':
          check(!runs && !fielded, 'Late bat contact')
          bat = true
          ground = false
          break
        case 'body':
          check(!runs && !fielded, 'Late body contact')
          padFirst = !bat
          body = e
          break
        case 'ground':
          ground = true
          break
        case 'break':
          if (e.by === 'keeper' || e.by === 'fielder') fielded = true
          break
        case 'attempt':
          check(!attempt, 'Run already in progress')
          attempt = true
          safe = {}
          break
        case 'grounded':
          safe[e.end] = e.safe
          break
        case 'throw':
          check(!e.crossed || attempt, 'Crossing without attempt')
          throwAt = turns + Number(e.crossed)
          fielded = true
          break
        case 'run': {
          check(attempt, 'Completion without attempted run')
          attempt = false
          safe = {}
          if (!eligible()) {
            deadTick = e.tick
            break
          }
          turns++
          runs++
          break
        }
        case 'penalty':
          x.penalty += 5
          break
        case 'boundary': {
          if (eligible()) {
            if (throwAt !== undefined) {
              turns = throwAt
              runs = throwAt + 4
            } else {
              const award = bat && !ground ? 6 : 4
              check(!e.crossed || attempt, 'Crossing without attempt')
              if (e.crossed) {
                runs++
                turns++
              }
              if (award >= runs) {
                runs = award
                turns = 0
                if (bat) boundary = award
              }
            }
          }
          deadTick = e.tick
          break
        }
      }
      if (deadTick === e.tick) break
      if (runs + sumExtras(x) >= needed) {
        if (runs && sumExtras(x) < needed && bat && !ground && !restricted) {
          const next = events
            .slice(i + 1)
            .find(
              (v) =>
                v.kind === 'ground' ||
                v.kind === 'boundary' ||
                (v.kind === 'catch' && v.fair && v.controlled)
            )
          if (next?.kind === 'catch') continue
        }
        deadTick = e.tick
        break
      }
    }
  const credited = resolveExtras(runs, bat, body, wide, x)
  return {
    legal,
    freeHit: r.freeHits && (noBall || (wide && f.freeHit)),
    runs: credited + sumExtras(x),
    bat: credited,
    extras: x,
    endsSwapped: turns % 2 === 1,
    boundary,
    wicket,
    deadTick
  }
}
