import { decodeServer, packedProtocol } from '../core/online/packed'
import { socketPath, ticksPerSecond, wireVersion, type ClientMessage, type MatchAction, type ServerMessage } from '../core/online/protocol'
import { Frames } from '../core/online/frames'

type Out = ClientMessage extends infer M ? M extends ClientMessage ? Omit<M, 'v'> : never : never
const tokenKey = 'feather-online-guest-v1'
const store = (value?: string | null) => {
  try {
    if (value === undefined) return sessionStorage.getItem(tokenKey)
    if (value === null) sessionStorage.removeItem(tokenKey)
    else sessionStorage.setItem(tokenKey, value)
  } catch { /* Storage is optional for private browsing and temporary guest sessions. */ }
  return null
}

export class Connection {
  readonly frames = new Frames()
  private socket: WebSocket | undefined
  private token = store()
  private tries = 0
  private sequence = 0
  private match = ''
  private readonly latency = new Map<number, number>()
  private readonly commands = new Map<string, number>()
  private pingId = 0
  private retry: number | undefined
  private pingTimer: number | undefined
  private stopped = true
  connected = false
  rtt: number | undefined
  feedback: number | undefined
  private timed: { id: string; kind: 'release' | 'swing'; at: number } | undefined

  get pendingTiming() {
    const action = this.timed
    return action && performance.now() - action.at < 1200 ? action.kind : undefined
  }
  constructor(private readonly message: (m: ServerMessage) => void, private readonly status: (s: string) => void) {}
  open() {
    if (this.socket || !this.stopped) return
    this.stopped = false
    this.tries = 0
    this.connect()
  }
  private connect() {
    if (this.stopped) return
    this.status(this.tries ? 'Reconnecting…' : 'Connecting…')
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + socketPath, packedProtocol)
    this.socket = ws
    ws.onopen = () => this.send(this.token ? { type: 'hello', resume: this.token } : { type: 'hello' })
    ws.onmessage = ({ data }: MessageEvent<string>) => {
      if (this.socket !== ws) return
      let m: ServerMessage | undefined
      try { m = decodeServer(JSON.parse(data)) } catch { return }
      if (!m) return
      if (m.type === 'session') {
        this.token = m.token
        store(m.token)
        this.connected = true
        this.tries = 0
        this.sequence = m.seq
        this.status(m.resumed ? 'Reconnected' : 'Connected')
        this.ping()
      } else if (m.type === 'error' && m.code === 'session-active') {
        ws.close(1000)
        return
      } else if (m.type === 'error' && m.code === 'resume') {
        this.token = null
        store(null)
        if (this.match) this.status('Previous session expired')
        this.send({ type: 'hello' })
      } else if (m.type === 'start') {
        if (this.match !== m.match) {
          this.match = m.match
          this.frames.reset(m.match)
        }
      } else if (m.type === 'lobby' && !m.lobby) {
        this.match = ''
        this.frames.reset()
      } else if (m.type === 'snapshot' && !this.frames.push(m.state, performance.now())) return
      else if (m.type === 'pong') {
        const at = this.latency.get(m.id)
        if (at !== undefined) {
          this.rtt = performance.now() - at
          this.latency.delete(m.id)
        }
      } else if (m.type === 'ack') {
        if (this.timed?.id === m.id) this.timed = undefined
        const at = this.commands.get(m.id)
        if (at !== undefined) {
          this.feedback = performance.now() - at
          this.commands.delete(m.id)
        }
      }
      if (m.type !== 'session') this.message(m)
    }
    ws.onclose = () => {
      if (this.socket !== ws) return
      this.socket = undefined
      this.connected = false
      this.rtt = undefined
      this.latency.clear()
      this.commands.clear()
      this.timed = undefined
      this.feedback = undefined
      window.clearTimeout(this.pingTimer)
      if (this.stopped) return
      this.tries++
      this.status(this.tries > 1 ? 'Server unavailable · retrying' : 'Connection lost · reconnecting')
      this.retry = window.setTimeout(() => this.connect(), Math.min(4000, this.tries * 600))
    }
  }
  private ping() {
    if (!this.connected) return
    if (this.latency.size >= 4) this.latency.clear()
    this.latency.set(++this.pingId, performance.now())
    this.send({ type: 'ping', id: this.pingId })
    this.pingTimer = window.setTimeout(() => this.ping(), 1500)
  }
  send(message: Out) {
    if (this.socket?.readyState !== WebSocket.OPEN || this.socket.bufferedAmount > 8192) return false
    this.socket.send(JSON.stringify({ v: wireVersion, ...message }))
    return true
  }
  command(action: MatchAction) {
    const state = this.frames.latest
    const now = performance.now()
    if (!this.connected || !state || !state.available.includes(action.kind) || state.paused || now - this.frames.received > 1000)
      return false
    const seq = ++this.sequence
    const id = globalThis.crypto?.randomUUID?.() ?? 'cmd-' + seq
    const lag = Math.max(0, now - this.frames.received) + (this.rtt ?? 20)
    const tick = state.tick + Math.min(36, Math.max(1, Math.ceil(lag * ticksPerSecond / 1000) + 1))
    if (!this.send({ type: 'command', id, seq, tick, match: state.match, phase: state.phase, delivery: state.delivery, action }))
      return false
    this.commands.set(id, now)
    if (action.kind === 'release' || action.kind === 'swing') this.timed = { id, kind: action.kind, at: now }
    if (this.commands.size > 64) this.commands.delete(this.commands.keys().next().value!)
    return true
  }
  timing(now: number) {
    const state = this.frames.latest
    if (!state?.timing || state.paused) return null
    return state.timing.until - state.tick -
      (now - this.frames.received + (this.rtt ?? 20)) * ticksPerSecond / 1000
  }
  close() {
    this.stopped = true
    this.send({ type: 'leave' })
    this.socket?.close(1000)
    this.socket = undefined
    this.connected = false
    this.timed = undefined
    this.match = ''
    this.frames.reset()
    window.clearTimeout(this.retry)
    window.clearTimeout(this.pingTimer)
  }
}
