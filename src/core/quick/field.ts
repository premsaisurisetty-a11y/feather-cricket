import { inside, limitToRope, type Boundary, type Conditions, type Air } from '../environment'
import { players } from '../teams/clubs'
import { effect } from '../teams/players'
import { advance, dt, flightVelocity, type Ball } from '../ball'
import { clamp, type Target } from '../delivery'
import type { End, Event } from '../rules/facts'
import { Random, type Skill } from './ai'
import { ends, wicket, type Running } from './running'

export const formations = {
  Balanced: [3, 0, 0],
  Defensive: [4, 8, 0],
  Aggressive: [1, -6, -2],
  Powerplay: [2, 0, 2],
  'Boundary protection': [5, 16, 2],
  'Spin attack': [2, -15, -3],
  'Pace attack': [3, 12, -1],
  'Final-over defense': [5, -7, 3]
} as const
export type Formation = keyof typeof formations
export const distance = (a: Target, b: Target) => Math.hypot(a.x - b.x, a.z - b.z)
export function layout(name: Formation, limit: number, rope: Boundary = 57) {
  const [deep, rotation, shift] = formations[name]
  const places = [
    { x: 0.45, z: 14 },
    { x: 0, z: -12.7 },
    { x: -3.1, z: -13.4 },
    { x: 3.9, z: -14.2 }
  ]
  const angles = [-47, 48, 93, -97, 12, 137, -143]
  for (const [i, value] of angles.entries()) {
    const angle = ((value + rotation) * Math.PI) / 180
    const radius = i < Math.min(limit, deep) ? 50 : 20 + shift
    places.push(limitToRope({ x: radius * Math.sin(angle), z: radius * Math.cos(angle) }, rope, 2))
  }
  return places
}
export type Action =
  | 'Ready'
  | 'Chase'
  | 'Cover'
  | 'Dive'
  | 'Slide'
  | 'Catch'
  | 'Dropped'
  | 'Collect'
  | 'Throw'
  | 'Relay'
  | 'Recover'
  | 'Stop'
  | 'Save'
export class Fielder {
  dx = 0
  dz = 0
  cooldown = 0
  action: Action = 'Ready'
  constructor(
    readonly id: string,
    public x: number,
    public z: number,
    readonly speed: number,
    readonly rope: Boundary = 57
  ) {}
  move(to: Target, others: Fielder[], dive = false, boost = 0) {
    const d = distance(this, to)
    const step = Math.min(d, this.speed * dt * (dive ? 1.43 + boost : 1))
    this.dx = (to.x - this.x) / (d || 1)
    this.dz = (to.z - this.z) / (d || 1)
    const next = { x: this.x + step * this.dx, z: this.z + step * this.dz }
    if (!inside(next, this.rope, 0.35) || others.some((f) => f !== this && distance(f, next) < 0.78))
      return
    this.x = next.x
    this.z = next.z
  }
}
export function predict(
  ball: Ball,
  players: Fielder[],
  delay: number,
  rope: Boundary = 57,
  conditions?: Conditions,
  air?: Air
) {
  const b = { ...ball }
  let best = Infinity,
    index = 0,
    point: Target = { ...b },
    threat = false
  let landing: Target | undefined
  for (let tick = 1; tick <= 480; tick++) {
    const event = advance(
      b,
      rope,
      undefined,
      'standard',
      (hit) => {
        landing ??= hit
      },
      conditions,
      air
    )
    if (event === 'Four' || event === 'Six') {
      threat = true
      break
    }
    if (tick % 6 !== 0 && !event) continue
    if (b.y <= 2.3) {
      for (const [i, f] of players.entries()) {
        const arrival = Math.max(delay, f.cooldown) + Math.max(0, distance(f, b) - 0.82) / f.speed / dt
        const difficult = !b.grounded && b.y > 1.8
        const chance = b.grounded
          ? 1
          : catchChance(
              Math.hypot(b.vx, b.vy, b.vz),
              Math.max(0, distance(f, b) - tick * f.speed * dt),
              difficult
            )
        const eta = Math.max(tick, arrival) + Math.max(0, arrival - tick) * 0.65 + (1 - chance) * 4
        if (eta < best) {
          best = eta
          index = i
          point = { x: b.x, z: b.z }
        }
      }
      if (best <= tick + 4) break
    }
    if (event) break
  }
  if (!Number.isFinite(best)) {
    point = { x: ball.x, z: ball.z }
    best = 480
  }
  const backup = players
    .map((p, i) => ({ i, d: distance(p, point) }))
    .filter((p) => p.i !== index)
    .sort((a, b) => a.d - b.d)[0]!.i
  return {
    index,
    backup,
    point,
    seconds: best * dt,
    landing,
    threat,
    speed: Math.hypot(ball.vx, ball.vz)
  }
}
export function throwEnd(from: Target, pair: Running): End {
  const margin = (end: End) => pair.eta(end) - distance(from, wicket(end)) / 29
  return margin('striker') >= margin('nonStriker') ? 'striker' : 'nonStriker'
}
export function launchThrow(ball: Ball, to: Target, offset: number, relay = false) {
  const length = distance(ball, to)
  const ticks = Math.max(5, Math.ceil(length / (length > 20 ? 32 : 24) / dt))
  const probe = { vx: 1, vy: 0, vz: 0, spin: 0 }
  let span = 0,
    drop = 0
  for (let i = 0; i < ticks; i++) {
    flightVelocity(probe)
    span += probe.vx * dt
    drop += probe.vy * dt
  }
  Object.assign(ball, {
    vx: (to.x + offset - ball.x) / span,
    vz: (to.z - ball.z) / span,
    vy: ((relay ? 1 : 0.44) - ball.y - drop) / span,
    spin: 0,
    swing: 0,
    bounce: 1,
    grounded: false
  })
  return ticks
}
export function catchChance(speed: number, reach: number, dive: boolean) {
  return clamp(1.08 - speed * 0.006 - reach * 0.13 - (dive ? 0.1 : 0), 0.32, 0.99)
}
export class Field {
  players: Fielder[]
  primary = 0
  backup = 1
  forecast: ReturnType<typeof predict> | undefined
  age = 0
  holder = -1
  held = 0
  relay = -1
  throws = 0
  thrower: string | undefined
  flying = 0
  receiving: End = 'striker'
  action = 'In play'
  catchTicks = 0
  diveTicks = 0
  power: { player: string; aerial?: number; slide?: number } | undefined
  powerApplied = false
  throwQueued = false
  manualReturn = false
  selectedEnd: End | undefined
  steer: Target | undefined
  controlled: number | undefined
  constructor(
    ids: string[],
    places: Target[],
    readonly ability: Skill,
    private random: Random,
    public assisted: boolean,
    readonly rope: Boundary = 57,
    readonly conditions?: Conditions,
    readonly air?: Air,
    private readonly ratings = (id: string) => players.get(id)?.ratings,
    private readonly local = false
  ) {
    if (
      ids.length !== 11 ||
      places.length !== 11 ||
      places.some(
        (p, i) =>
          !Number.isFinite(p.x + p.z) ||
          !inside(p, rope) ||
          places.slice(0, i).some((q) => distance(p, q) < 0.8)
      )
    )
      throw Error('Invalid field')
    this.players = ids.map(
      (id, i) =>
        new Fielder(
          id,
          places[i]!.x,
          places[i]!.z,
          7.65 * (1 + 0.08 * effect(this.ratings(id)?.agility)),
          rope
        )
    )
  }
  get outside() {
    return this.players.filter((p) => Math.hypot(p.x, p.z) > 27.4).length
  }
  get selected() {
    return this.players[this.holder >= 0 ? this.holder : this.controlled ?? this.primary]!
  }
  get returnTime() {
    if (this.holder >= 0 || this.flying) return 0
    const f = this.forecast
    if (!f) return 0
    return f.seconds + 0.21 + Math.min(...ends.map((e) => distance(f.point, wicket(e)))) / 29
  }
  private assign(b: Ball) {
    const f = predict(
      b,
      this.players,
      Math.max(0, this.ability.fieldDelay - this.age),
      this.rope,
      this.conditions,
      this.air
    )
    this.forecast = f
    this.primary = f.index
    this.backup = f.backup
  }
  private chase(b: Ball) {
    if (!this.forecast || this.age % 15 === 0) this.assign(b)
    const f = this.forecast!
    for (const [i, p] of this.players.entries()) {
      if (p.cooldown) {
        p.cooldown--
        if (!p.cooldown) p.action = 'Ready'
        continue
      }
      p.action = 'Ready'
      const slide = this.power?.player === p.id && b.y < 0.35 ? (this.power.slide ?? 0) : 0
      const manual = i === (this.controlled ?? this.primary) && this.steer
      if (manual) {
        p.action = 'Chase'
        p.move({ x: p.x + manual.x, z: p.z + manual.z }, this.players, this.diveTicks > 0, slide)
        continue
      }
      if (
        this.age <
        this.ability.fieldDelay - Math.round(4 * effect(this.ratings(p.id)?.reaction))
      )
        continue
      const selected = i === (this.controlled ?? this.primary)
      const manualDive = this.diveTicks > 0 && (!this.local || selected)
      if (this.local && !this.assisted && !manualDive) continue
      if (i === this.primary || (this.local && manualDive)) {
        if (this.local && this.controlled !== undefined && selected && !manualDive) continue
        if (!this.assisted && this.age < 180 && !manualDive) continue
        const dive =
          manualDive ||
          (this.assisted && distance(p, b) < 2.4 && distance(p, b) > 0.88 && (f.threat || f.speed > 14))
        p.action = dive ? (b.y < 0.3 ? 'Slide' : 'Dive') : 'Chase'
        p.move(distance(p, b) < 2.5 ? b : f.point, this.players, dive, slide)
      } else if (i === this.backup || i < 2) {
        p.action = 'Cover'
        const len = Math.hypot(b.vx, b.vz) || 1
        p.move(
          i < 2
            ? { x: 0.7, z: i ? -10.6 : 10.6 }
            : { x: f.point.x + (4 * b.vx) / len, z: f.point.z + (4 * b.vz) / len },
          this.players
        )
      }
    }
  }
  private collect(
    b: Ball,
    i: number,
    air: boolean,
    tick: number,
    events: Event[],
    protectedBall: boolean
  ) {
    const p = this.players[i]!
    if (!inside(p, this.rope) || !inside(b, this.rope)) return false
    const d = distance(b, p)
    const aerial = air && this.power?.player === p.id ? (this.power.aerial ?? 0) : 0
    const slide =
      !air && p.action === 'Slide' && this.power?.player === p.id ? (this.power.slide ?? 0) : 0
    const reach = Math.hypot(d, Math.max(0, b.y - 1.6))
    const extended =
      p.action === 'Dive' || p.action === 'Slide' || (this.diveTicks > 0 && i === (this.controlled ?? this.primary))
    if (
      p.cooldown ||
      reach > (extended ? 1.69 : 0.88) + aerial + slide / 2 ||
      b.y > (extended ? 2.55 : 2.13) + aerial
    )
      return false
    if (air) {
      const ok =
        (this.local ? this.catchTicks > 0 && i === (this.controlled ?? this.primary) : this.assisted || this.catchTicks > 0) &&
        this.random.next() <
          clamp(
            catchChance(Math.hypot(b.vx, b.vy, b.vz), d, extended) +
              0.06 * effect(this.ratings(p.id)?.catching),
            0.25,
            0.995
          )
      if (!ok) {
        p.action = 'Dropped'
        p.cooldown = 65
        this.action = 'Dropped'
        b.vy = -Math.max(1, Math.abs(b.vy) * 0.4)
        b.vx *= 0.54
        b.vz *= 0.54
        this.forecast = undefined
        return false
      }
      if (!protectedBall) {
        if (aerial) this.powerApplied = true
        p.action = 'Catch'
        this.action = 'Catch'
        events.push({ kind: 'catch', tick, controlled: true, fair: true, fielder: p.id })
        return true
      }
    }
    if (slide) this.powerApplied = true
    this.action = !inside(b, this.rope, 4)
      ? 'Save'
      : extended
        ? b.y < 0.3
          ? 'Slide'
          : 'Dive'
        : i === 1
          ? 'Keeper collection'
          : b.y < 0.35
            ? 'Stop'
            : 'Collect'
    p.action = i === 1 ? 'Collect' : (this.action as Action)
    this.holder = i
    this.primary = i
    this.held = 0
    this.flying = 0
    this.relay = -1
    b.vx = b.vy = b.vz = 0
    return false
  }
  private send(b: Ball, r: Running, tick: number, events: Event[]) {
    const p = this.selected
    const end = this.selectedEnd ?? throwEnd(p, r)
    this.receiving = end
    const to = wicket(end),
      d = distance(p, to)
    if (d > 42 && !this.throws) {
      const mid = { x: p.x / 2, z: (p.z + to.z) / 2 }
      const relay = this.players
        .map((f, i) => ({ i, d: distance(f, mid) }))
        .filter((f) => f.i !== this.holder && f.d < 17 && !this.players[f.i]!.cooldown)
        .sort((a, b) => a.d - b.d)[0]
      this.relay = relay?.i ?? -1
    }
    const destination = this.players[this.relay] ?? to
    const miss =
      this.random.signed() *
      (1 - 0.15 * effect(this.ratings(p.id)?.throwing)) *
      (0.04 + d * 0.005) *
      (1.35 - this.ability.precision * 0.55)
    this.flying = launchThrow(b, destination, miss, this.relay >= 0)
    this.throws++
    this.thrower = p.id
    events.push({ kind: 'throw', tick, crossed: r.crossed })
    p.action = this.relay >= 0 ? 'Relay' : 'Throw'
    this.action = this.relay >= 0 ? 'Relay' : d < 16 ? 'Short throw' : 'Long throw'
    p.cooldown = 46
    this.holder = -1
    this.manualReturn ||= this.throwQueued
    this.throwQueued = false
  }
  step(b: Ball, r: Running, tick: number, events: Event[], air: boolean, protectedBall = false) {
    this.age++
    if (this.catchTicks) this.catchTicks--
    if (this.diveTicks) this.diveTicks--
    if (this.holder >= 0) {
      const p = this.selected
      this.held++
      const end = this.selectedEnd ?? throwEnd(p, r)
      const to = wicket(end)
      if (distance(p, to) < 3) p.move(to, this.players)
      // Bring the ball into the hands rather than jumping it to the player centre.
      const gap = distance(b, p) || 1
      b.x += (p.x - b.x) * Math.min(1, 0.14 / gap)
      b.z += (p.z - b.z) * Math.min(1, 0.14 / gap)
      b.y += clamp(1 - b.y, -0.12, 0.12)
      if (distance(p, to) < 0.78 && this.held > 8) {
        const reach = distance(b, to) || 1
        b.x += (to.x - b.x) * Math.min(1, 0.18 / reach)
        b.z += (to.z - b.z) * Math.min(1, 0.18 / reach)
        b.y += clamp(0.64 - b.y, -0.23, 0.23)
        if (distance(b, to) > 0.11 || b.y > 0.75) return false
        events.push(...r.evidence(end, tick, p === this.players[1] ? 'keeper' : 'fielder', p.id))
        this.action = 'Wicket broken'
        return true
      }
      if (p === this.players[1] && end === 'striker' && distance(p, to) < 3 && this.held < 55)
        return false
      if (
        this.held >= 17 &&
        (this.throwQueued || (!this.local && (this.assisted || this.held >= 165 || this.throws > 0)))
      ) {
        if (this.throws >= 3) return true
        this.send(b, r, tick, events)
      }
      return false
    }
    if (this.flying) {
      const result = advance(b, this.rope, undefined, 'standard', undefined, this.conditions, this.air)
      this.flying--
      if (result === 'Stumps') {
        const end = b.z < 0 ? 'striker' : 'nonStriker'
        events.push(...r.evidence(end, tick, 'fielder', this.thrower))
        this.action = 'Direct hit'
        return true
      }
      if (result === 'Four' || result === 'Six') {
        events.push({ kind: 'boundary', tick })
        return true
      }
      if (this.relay >= 0) {
        if (this.collect(b, this.relay, false, tick, events, false)) return true
      } else {
        const i = this.receiving === 'striker' ? 1 : 0
        const cover = this.players[i]!
        if (cover.cooldown) cover.cooldown--
        else if (distance(cover, b) < 2.5) cover.move(b, this.players)
        if (!this.flying && distance(cover, b) < 0.88) this.collect(b, i, false, tick, events, false)
      }
      if (!this.flying) this.forecast = undefined
      return false
    }
    this.chase(b)
    for (const [i] of this.players.entries()) {
      if (this.collect(b, i, air, tick, events, protectedBall)) return true
      if (this.holder >= 0) break
    }
    return false
  }
}
