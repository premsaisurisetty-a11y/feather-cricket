import { randomBytes, randomUUID } from 'node:crypto'
import { LocalMatch } from '../src/core/local/match'
import { defaultProfiles, type Intent, type Pair, type Seat } from '../src/core/local/input'
import { centreTick } from '../src/core/bowling'
import { onlineConditions } from '../src/core/online/conditions'
import { strokes } from '../src/core/practice'
import { Commentary } from '../src/presentation/broadcast'
import { Recorder, stride, writePose } from '../src/presentation/replay'
import { inputLate, inputLead, snapshotInterval, type MatchAction, type PlayCommand, type ServerMessage, type Settings, type WireCard } from '../src/core/online/protocol'

export type Out = ServerMessage extends infer M ? M extends ServerMessage ? Omit<M, 'v'> : never : never
type Send = (seat: Seat, msg: Out) => void
type Pending = { seat: Seat; command: PlayCommand; at: number }
const edges = { Prepare: 'start', 'Run-up': 'release', Batting: 'swing', Review: 'advance', Break: 'advance' } as const
const controls: MatchAction[] = [
  { kind: 'toss', choice: 'bat' }, { kind: 'start' }, { kind: 'release' }, { kind: 'swing' }, { kind: 'advance' },
  { kind: 'stroke', value: 0 }, { kind: 'effort', value: 0 }, { kind: 'delivery', value: 0 }, { kind: 'formation', value: 0 },
  { kind: 'target', x: 0, z: -5 }, { kind: 'steer', x: 0, z: 0 }, { kind: 'select', value: 0 },
  { kind: 'left' }, { kind: 'right' }, { kind: 'up' }, { kind: 'down' },
  { kind: 'run' }, { kind: 'cancel' }, { kind: 'dive' }, { kind: 'catch' }, { kind: 'throw' }, { kind: 'end' }, { kind: 'power' }
]
function intent(a: Exclude<MatchAction, { kind: 'toss' }>): Intent {
  const { kind, ...data } = a
  return { type: ['start', 'release', 'swing', 'advance'].includes(kind) ? 'play' : kind, ...data } as Intent
}

export class OnlineMatch {
  readonly id = 'online-' + randomUUID()
  readonly local: LocalMatch
  readonly recorder = new Recorder()
  private commentary = new Commentary()
  private pending: Pending[] = []
  private seen: Pair<Set<string>> = [new Set(), new Set()]
  private revision = 0
  private changedAt = 0
  private previous = ''
  private steeringUntil = 0
  tick = 0
  epoch = 0
  get g() { return this.local.game }
  get paused() { return this.local.paused }
  get complete() { return this.g.phase === 'Result' }
  get delivery() { return this.g.context?.deliveryId ?? '' }
  constructor(teams: Pair<string>, settings: Settings, private readonly send: Send, opening?: Seat,
      seed = randomBytes(4).readUInt32LE()) {
    this.local = new LocalMatch({
      teams, names: ['Player 1', 'Player 2'], profiles: defaultProfiles(), mode: 'keyboard',
      venue: settings.venue, format: settings.format, seed, featherPower: settings.power,
      assisted: settings.assisted, conditions: onlineConditions(settings, seed)
    }, opening, this.id)
  }
  private both(msg: Out) {
    this.send(0, msg)
    this.send(1, msg)
  }
  private allowed(seat: Seat, action: MatchAction, queued = false) {
    const { g, local } = this
    if (this.paused || this.complete) return false
    if (action.kind === 'toss') return g.phase === 'Toss' && seat === local.tossOwner &&
      (local.agreedOpening === undefined || action.choice === 'bat')
    if (action.kind === 'release' && queued)
      return g.phase === 'Run-up' && seat === local.fielding
    const expected = edges[g.phase as keyof typeof edges]
    const entry = intent(action)
    if (entry.type === 'play' && action.kind !== expected) return false
    if (action.kind === 'power' && g.powers.get(local.options.teams[seat])?.reason(g.powerAction(local.options.teams[seat])) !== '')
      return false
    return local.allowed(seat, entry)
  }
  private ack({ seat, command }: Pending, reason?: string) {
    this.send(seat, { type: 'ack', id: command.id, seq: command.seq, tick: this.tick, accepted: !reason,
      ...(reason ? { reason } : {}) })
  }
  command(seat: Seat, command: PlayCommand) {
    const entry = { seat, command, at: Math.max(this.tick + 1, command.tick) }
    const seen = this.seen[seat]
    if (seen.has(command.id)) return this.ack(entry, 'Duplicate command')
    if (command.match !== this.id || command.delivery !== this.delivery || command.phase !== this.g.phase)
      return this.ack(entry, 'Stale match state')
    if (command.tick > this.tick + inputLead || command.tick < this.tick - inputLate)
      return this.ack(entry, 'Outside input window')
    if (!this.allowed(seat, command.action, true)) return this.ack(entry, 'Action unavailable')
    if (this.pending.length >= 64 || this.pending.some((p) => p.seat === seat && p.at === entry.at &&
      p.command.action.kind === command.action.kind)) return this.ack(entry, 'Action already queued')
    if (seen.size >= 256) seen.delete(seen.values().next().value!)
    seen.add(command.id)
    this.pending.push(entry)
  }
  step() {
    if (this.paused || this.complete) return
    const { g, local } = this
    this.tick++
    const previous = g.phase
    const due = this.pending.filter((p) => p.at <= this.tick)
    this.pending = this.pending.filter((p) => p.at > this.tick)
    if (this.steeringUntil && this.tick >= this.steeringUntil) {
      this.steeringUntil = 0
      local.steer(local.fielding)
    }
    for (const entry of due) {
      const { seat, command } = entry
      const action = command.action
      if (command.delivery !== this.delivery || command.phase !== g.phase || !this.allowed(seat, action)) {
        this.ack(entry, 'Action expired')
        continue
      }
      if (action.kind === 'toss') local.choose(seat, action.choice)
      else if (action.kind === 'steer') {
        local.steer(seat, action)
        this.steeringUntil = this.tick + 18
      } else if (!local.router.submit(seat, intent(action))) {
        this.ack(entry, 'Action already queued')
        continue
      }
      this.ack(entry)
    }
    if (g.phase === 'Prepare') this.recorder.begin(g)
    local.step()
    if (g.moving) this.recorder.observe(g, this.tick)
    if (g.last && (g.phase === 'Review' || g.phase === 'Break' || this.complete) && previous !== g.phase) {
      const { entry, evidence } = this.recorder.finish(g, this.tick)
      this.both({ type: 'event', match: this.id, tick: this.tick, boundary: entry.decision.boundary,
        wicket: !!entry.decision.wicket, text: this.commentary.delivery(entry.facts, entry.decision, evidence,
          { finalOver: g.card.balls >= (g.card.rules.overs - 1) * 6 }) })
      this.both(this.card())
      if (g.snapshot.result) this.both({ type: 'complete', match: this.id, result: g.snapshot.result })
    }
    this.publish()
  }
  setPaused(value: boolean) {
    if (this.complete || this.paused === value) return
    this.local.setPaused(value)
    for (const entry of this.pending) this.ack(entry, 'Connection interrupted')
    this.pending = []
    this.steeringUntil = 0
    this.epoch++
    this.publish(true)
  }
  abandon() {
    if (this.complete) return
    this.g.match.abandon()
    this.g.snapshot = this.g.match.snapshot()
    this.g.phase = 'Result'
    this.local.setPaused(false)
    this.both({ type: 'complete', match: this.id, result: this.g.snapshot.result! })
    this.both(this.card())
    this.publish(true)
  }
  dispose() {
    this.local.dispose()
    this.pending = []
  }
  private card(): Out {
    const innings: WireCard[] = this.g.snapshot.innings.map(
      ({ batting, fielding, score, overs, wickets, runRate, extras, battingCard, bowlingCard }) =>
        ({ batting, fielding, score, overs, wickets, runRate, extras, battingCard, bowlingCard }))
    const clips = this.clips().map((clip) => ({ id: clip.id, labels: clip.kinds }))
    return { type: 'card', match: this.id, innings, clips }
  }
  private clips() {
    return [...new Set([this.recorder.latest, ...this.recorder.archive])].filter((clip) => clip !== undefined)
  }
  replay(seat: Seat, id: string) {
    const clip = this.clips().find((c) => c.id === id)
    if (!clip) return false
    this.send(seat, { type: 'clip', match: this.id, clip: { id, labels: clip.kinds, players: clip.players,
      frames: Array.from(clip.frames, (n) => Math.round(n * 1000) / 1000) } })
    return true
  }
  resync(seat: Seat) {
    this.send(seat, { type: 'start', match: this.id })
    this.send(seat, this.card())
    this.snapshot(seat)
  }
  private publish(force = false) {
    const stamp = this.g.phase + '/' + this.delivery
    if (stamp !== this.previous) {
      this.previous = stamp
      this.changedAt = this.tick
      this.epoch++
      force = true
    }
    // The release window starts within Run-up, without a phase transition.
    if (!force && this.tick % snapshotInterval) return
    const publicState = this.publicState()
    this.snapshot(0, publicState)
    this.snapshot(1, publicState)
  }
  private publicState() {
    const { g, local } = this
    const card = g.snapshot.innings.at(-1)
    const frame: number[] = card && g.field ? new Array<number>(stride) : []
    if (frame.length) writePose(g, this.tick, frame, 0,
      ['Review', 'Break', 'Result'].includes(g.phase) ? this.tick - this.changedAt : 0,
      g.phase === 'Prepare' && card?.history.length === 0 ? this.tick - this.changedAt : 145)
    for (let i = 0; i < frame.length; i++) frame[i] = Math.round(frame[i]! * 1000) / 1000
    return {
      match: this.id, tick: this.tick, epoch: this.epoch, phase: g.phase,
      delivery: this.delivery, batting: local.batting, toss: local.tossOwner, advance: local.advanceOwner,
      paused: this.paused, reversed: local.agreedOpening !== undefined, runs: card?.score ?? 0,
      wickets: card?.wickets ?? 0, overs: card?.overs ?? '0.0',
      target: card?.target ?? null, innings: g.snapshot.innings.length, limit: card?.rules.overs ?? 0,
      power: local.options.teams.map((team) => {
        const m = g.powers.get(team)
        return { charge: m?.percent ?? 0, cooldown: m?.cooldown ?? 0, active: !!m?.active, uses: m?.uses ?? 0 }
      }),
      frame,
      players: frame.length ? [...g.field.players.map((p) => p.id), ...g.runners.pair.map((p) => p.id)] : [],
      velocity: g.shot ? [g.shot.ball.vx, g.shot.ball.vy, g.shot.ball.vz] as const : null,
      result: g.snapshot.result ?? null
    } satisfies Omit<import('../src/core/online/protocol').Snapshot, 'seq' | 'timing' | 'available' | 'own'>
  }

  private snapshot(seat: Seat, publicState = this.publicState()) {
    const { g, local } = this
    const release = g.phase === 'Run-up' && g.bowl.state === 'RELEASE_WINDOW'
    const fielding = seat === local.fielding
    this.send(seat, { type: 'snapshot', state: {
      ...publicState, seq: ++this.revision,
      timing: release && fielding ? { kind: 'release', until: this.tick + centreTick - g.bowl.age } :
        g.phase === 'Batting' && !fielding && !g.shot?.swing && g.shot ?
          { kind: 'swing', until: this.tick + g.shot.target - g.shot.tick } : null,
      available: controls.filter((a) => this.allowed(seat, a)).map((a) => a.kind),
      own: { shot: Object.keys(strokes).indexOf(local.battingPlans[seat].stroke),
        delivery: fielding ? g.bowl?.index ?? 0 : 0,
        effort: fielding ? g.bowl?.power ?? 1 : local.battingPlans[seat].power,
        aim: fielding && g.phase === 'Prepare' ? g.bowl.aim : null, angle: local.battingPlans[seat].aim,
        formation: g.formation,
        selected: fielding ? g.field?.selected.id ?? '' : '', end: fielding ? g.field?.selectedEnd ?? '' : '' },
    } })
  }
}
