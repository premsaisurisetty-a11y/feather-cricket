import type { QuickMatch } from '../core/quick/game'
import { crease } from '../core/quick/running'
import { motion } from '../characters/match'
import { actions } from '../characters/rig'
import { highlights, type Evidence, type Highlight } from './broadcast'

export const stride = 3 + 5 * 13
export const maxFrames = 152
export const maxClips = 8
const actionIndex = new Map(actions.map((action, index) => [action, index]))
export const frameStep = 5

export interface Clip {
  readonly id: string
  readonly frames: Float32Array
  readonly players: readonly string[]
  readonly kinds: readonly Highlight[]
  readonly contact?: {
    frame: number
    blade: { x: number; y: number; z: number }
    hand: 1 | -1
  }
}

export class ReplayClock {
  position = 0
  speed = 1
  paused = false
  private last: number | undefined
  constructor(readonly length: number) {}
  step(at: number) {
    const elapsed = this.last === undefined ? 0 : Math.min(100, Math.max(0, at - this.last))
    this.last = at
    if (!this.paused)
      this.position = Math.min(
        this.length - 1,
        this.position + (elapsed * 0.12 * this.speed) / frameStep
      )
    return this.position >= this.length - 1
  }
}

export function writePose(g: QuickMatch, tick: number, frame: number[] | Float32Array, i = 0, review = 0, entrance = 145) {
  const b = g.shot?.ball
  frame[i++] = b?.x ?? g.field.players[0]!.x
  frame[i++] = b?.y ?? 1.4
  frame[i++] = b?.z ?? g.field.players[0]!.z
  for (let n = 0; n < 13; n++) {
    const f = g.field.players[n],
      r = g.runners.pair[n - 11]
    const x = f?.x ?? (n === 11 ? -0.67 : 1.32)
    const z = f?.z ?? r!.z
    const [action, at] = motion(g, n, tick, review, entrance)
    frame[i++] = x
    frame[i++] = z
    const moving = f ? f.action === 'Chase' || f.action === 'Cover' || f.action === 'Dive' || f.action === 'Slide' : r?.direction
    frame[i++] = moving ? Math.atan2(f?.dx ?? 0, f?.dz ?? r!.direction) :
      n === 11 ? 0 : n === 12 ? Math.PI : Math.atan2(-x, -8.6 - z)
    frame[i++] = actionIndex.get(action) ?? -1
    frame[i++] = at
  }
}

export class Recorder {
  readonly archive: Clip[] = []
  latest: Clip | undefined
  private readonly buffer: Float32Array
  private id = ''
  private count = 0
  private impact: Clip['contact']
  private players: string[] = []
  private power = 0
  private caughtDive = false
  private nearCatch = false
  private priorDive = new Set<string>()
  constructor(readonly simulated = true) {
    this.buffer = new Float32Array(simulated ? maxFrames * stride : 0)
  }
  private uses(g: QuickMatch) {
    let uses = 0
    for (const p of g.powers.values()) uses += p.uses
    return uses
  }
  begin(g: QuickMatch) {
    if (this.id === g.context.deliveryId) return
    this.id = g.context.deliveryId
    this.count = 0
    this.impact = undefined
    this.power = this.uses(g)
    this.caughtDive = false
    this.nearCatch = false
    this.priorDive.clear()
    this.players = [...g.field.players.map((p) => p.id), ...g.runners.pair.map((p) => p.id)]
    if (this.simulated) this.sample(g, 0)
  }
  private sample(g: QuickMatch, tick: number) {
    const i = (this.count++ % maxFrames) * stride
    writePose(g, tick, this.buffer, i)
  }
  observe(g: QuickMatch, tick: number) {
    for (const f of g.field.players) {
      if (f.action === 'Dropped') this.nearCatch = true
      if (f.action === 'Catch' && this.priorDive.has(f.id)) this.caughtDive = true
      if (f.action === 'Dive') this.priorDive.add(f.id)
      else this.priorDive.delete(f.id)
    }
    if (!this.simulated) return
    const shot = g.shot
    if (shot?.swing && shot.marker >= 0 && shot.marker === shot.tick && !this.impact)
      this.impact = { frame: this.count, blade: shot.blade(), hand: shot.swing.hand }
    if (tick % frameStep === 0) this.sample(g, tick)
  }
  finish(g: QuickMatch, tick: number) {
    const entry = g.card.history.at(-1)!
    const broken = entry.facts.events
      .slice()
      .reverse()
      .find((e) => e.kind === 'break' && e.by !== 'ball')
    const sign = broken?.kind === 'break' ? (broken.end === 'striker' ? -1 : 1) : 0
    const evidence: Evidence = {
      dive: this.caughtDive,
      margin: sign ? crease - Math.max(...g.runners.pair.map((r) => sign * r.z + r.reach)) : Infinity,
      usedPower: this.uses(g) > this.power,
      winner: !!g.snapshot.result?.winner,
      nearCatch: this.nearCatch || g.field.action === 'Dropped'
    }
    if (this.simulated) {
      this.sample(g, tick)
      const n = Math.min(maxFrames, this.count)
      const frames = new Float32Array(n * stride)
      const start = (this.count - n) % maxFrames
      const tail = Math.min(n, maxFrames - start)
      frames.set(this.buffer.subarray(start * stride, (start + tail) * stride))
      if (n > tail) frames.set(this.buffer.subarray(0, (n - tail) * stride), tail * stride)
      const kinds = highlights(entry.decision, evidence)
      const marker = this.impact
      const contact = marker && marker.frame >= this.count - n && marker.frame < this.count ?
        { ...marker, frame: marker.frame - (this.count - n) } : undefined
      const clip: Clip = { id: entry.facts.deliveryId, players: this.players.slice(), frames, kinds, ...(contact ? { contact } : {}) }
      this.latest = clip
      if (kinds.length) {
        this.archive.unshift(clip)
        if (this.archive.length > maxClips) this.archive.pop()
      }
    }
    return { entry, evidence }
  }
  get bytes() {
    let bytes = this.buffer.byteLength
    if (this.latest && !this.archive.includes(this.latest)) bytes += this.latest.frames.byteLength
    for (const clip of this.archive) bytes += clip.frames.byteLength
    return bytes
  }
}
