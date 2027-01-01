import { encodeSnapshot, packedProtocol } from '../src/core/online/packed'
import { snapshotBackpressure } from './backpressure'
import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import { clubs } from '../src/core/teams/clubs'
import { seats, type Pair, type Seat } from '../src/core/local/input'
import { decodeClient, maxPacketBytes, socketPath, ticksPerSecond, wireVersion, type ClientMessage, type Lobby, type Settings } from '../src/core/online/protocol'
import { OnlineMatch, type Out } from './match'

interface Peer {
  socket: WebSocket
  id: string
  ip: string
  joined: number
  alive: boolean
  window: number
  packets: number
  commands: number
  session?: Guest
}
interface Guest {
  id: string
  token: string
  peer: Peer | undefined
  expires: number
  seq: number
  room: Room | undefined
  queue: string | undefined
}
interface Room {
  id: string
  code: string | null
  mode: Lobby['mode']
  settings: Settings
  host: Seat
  slots: Pair<Guest | null>
  teams: Pair<string>
  ready: Pair<boolean>
  rematch: Pair<boolean>
  match: OnlineMatch | undefined
  updated: number
  expired: boolean
  opening?: Seat
}

export interface ServerOptions {
  origins: string[]
  graceMs: number
  idleMs: number
  maxClients: number
  maxPerIp: number
  clock?: () => number
  manual?: boolean
  compressSnapshots?: boolean
  compressionThreshold?: number
  compressionConcurrency?: number
}
const options: ServerOptions = {
  origins: ['http://127.0.0.1:4174', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000',
    'http://localhost:4174', 'http://localhost:5173', 'http://localhost:3000'],
  graceMs: 30000, idleMs: 20 * 60 * 1000, maxClients: 128, maxPerIp: 12
}
export const serverDefaults = Object.freeze(options)
const settingsKey = ({ format, venue, pitch, weather, power, assisted }: Settings) =>
  JSON.stringify([format, venue, pitch, weather, power, assisted])
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const invitation = () => Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]!).join('')
const stepMs = 1000 / ticksPerSecond

export function onlineServer(userOptions: Partial<ServerOptions> = {}) {
  const cfg = { ...options, ...userOptions }
  const now = cfg.clock ?? Date.now
  const peers = new Set<Peer>()
  const tokens = new Map<string, Guest>()
  const rooms = new Set<Room>()
  const invitations = new Map<string, Room>()
  const queue = new Map<string, Guest[]>()
  const stats = { snapshots: 0, bytes: 0, ticks: 0, rejected: 0, resumes: 0, completed: 0, slowFrames: 0, tickCpuMs: 0 }
  const metrics = () => ({ ...stats, connections: peers.size, guests: tokens.size, rooms: rooms.size,
    active: [...rooms].filter((r) => r.match && !r.match.paused && !r.match.complete).length,
    replayBytes: [...rooms].reduce((n, r) => n + (r.match?.recorder.bytes ?? 0), 0) })
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || req.url !== '/health') {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ status: 'ok', protocol: wireVersion }))
  })
  const wss = new WebSocketServer({
    noServer: true,
    handleProtocols: protocols => protocols.has(packedProtocol) ? packedProtocol : false,
    maxPayload: maxPacketBytes,
    perMessageDeflate: cfg.compressSnapshots === false ? false : {
      threshold: cfg.compressionThreshold ?? 512,
      serverNoContextTakeover: true,
      clientNoContextTakeover: true,
      concurrencyLimit: cfg.compressionConcurrency ?? 4,
      zlibDeflateOptions: { level: 1, memLevel: 4 }
    }
  })
  server.on('upgrade', (req, socket, head) => {
    const ip = req.socket.remoteAddress ?? ''
    if (req.url !== socketPath || !req.headers.origin || !cfg.origins.includes(req.headers.origin) ||
        peers.size >= cfg.maxClients || [...peers].filter((p) => p.ip === ip).length >= cfg.maxPerIp ||
        tokens.size >= cfg.maxClients * 4) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => connect(ws, ip))
  })
  function send(peer: Peer | undefined, msg: Out) {
    const ws = peer?.socket
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    const pressure = snapshotBackpressure(ws.bufferedAmount, msg.type === 'snapshot')
    if (pressure === 'close') {
      ws.terminate()
      return
    }
    if (pressure === 'skip') return
    const packed = msg.type === 'snapshot' && ws.protocol === packedProtocol
    const data = JSON.stringify(packed ? encodeSnapshot(msg.state) : { v: wireVersion, ...msg })
    stats.bytes += Buffer.byteLength(data)
    if (msg.type === 'snapshot') stats.snapshots++
    // Only public gameplay visuals use compression. Session messages never enter the dictionary.
    ws.send(data, { compress: (msg.type === 'snapshot' && !packed) || msg.type === 'clip' })
  }
  function error(peer: Peer, code: string, message: string) {
    stats.rejected++
    send(peer, { type: 'error', code, message })
  }
  function connect(socket: WebSocket, ip: string) {
    const peer: Peer = { socket, id: randomUUID(), ip, joined: now(), alive: true, window: now(), packets: 0, commands: 0 }
    peers.add(peer)
    socket.on('error', () => socket.terminate())
    socket.on('pong', () => { peer.alive = true })
    socket.on('close', () => disconnect(peer))
    socket.on('message', (data, binary) => {
      if (now() - peer.window >= 1000) {
        peer.window = now()
        peer.packets = peer.commands = 0
      }
      if (++peer.packets > 100) {
        error(peer, 'rate', 'Too many messages')
        socket.close(1008)
        return
      }
      const packet = binary ? { error: 'malformed' as const } : decodeClient(String(data), Buffer.byteLength(String(data)))
      if ('error' in packet) {
        error(peer, packet.error, 'Unsupported or invalid message')
        if (packet.error !== 'malformed') socket.close(1008)
        return
      }
      if (packet.message.type === 'command' && ++peer.commands > 60) {
        error(peer, 'rate', 'Too many commands')
        return
      }
      receive(peer, packet.message)
    })
  }
  function welcome(peer: Peer, resume?: string) {
    if (peer.session) return error(peer, 'session', 'Already connected')
    const saved = resume ? tokens.get(resume) : undefined
    if (saved?.peer) return error(peer, 'session-active', 'The previous connection is still open')
    if (resume && (!saved || saved.expires <= now()))
      return error(peer, 'resume', 'The saved session is unavailable')
    if (saved) tokens.delete(saved.token)
    const guest = saved ?? { id: randomUUID(), seq: 0, room: undefined, queue: undefined }
    const session: Guest = Object.assign(guest, { peer, token: randomBytes(32).toString('base64url'), expires: Infinity })
    tokens.set(session.token, session)
    peer.session = session
    send(peer, { type: 'session', session: guest.id, token: session.token, connection: peer.id, seq: guest.seq, resumed: !!saved })
    if (saved) stats.resumes++
    if (session.room) {
      refreshPause(session.room)
      lobby(session.room)
      session.room.match?.resync(seatOf(session.room, session))
    } else send(peer, { type: 'lobby', lobby: null })
  }
  const seatOf = (room: Room, guest: Guest): Seat => room.slots[0] === guest ? 0 : 1
  function lobby(room: Room) {
    const members = seats.map((i) => room.slots[i] ? {
      team: room.teams[i], ready: room.ready[i], connected: !!room.slots[i]?.peer, rematch: room.rematch[i]
    } : null) as Lobby['members']
    const guest = room.slots.find((slot) => slot && !slot.peer)
    for (const seat of seats) {
      send(room.slots[seat]?.peer, { type: 'lobby', lobby: {
        mode: room.mode, code: room.code, seat, host: room.host, settings: room.settings, members,
        match: room.match?.id ?? null, graceMs: guest ? Math.max(0, guest.expires - now()) : null
      } })
    }
  }
  function unqueue(guest: Guest, notify = true) {
    if (guest.queue) {
      const key = guest.queue
      const remaining = queue.get(key)?.filter((g) => g !== guest)
      if (remaining?.length) queue.set(key, remaining)
      else queue.delete(key)
      guest.queue = undefined
    }
    if (notify) send(guest.peer, { type: 'queue', waiting: false })
  }
  function create(host: Guest, settings: Settings, opponent?: Guest) {
    if (rooms.size >= cfg.maxClients) {
      if (host.peer) error(host.peer, 'capacity', 'No rooms are currently available')
      if (opponent) enqueue(opponent, settings)
      return
    }
    let code: string | null = null
    if (!opponent) do { code = invitation() } while (invitations.has(code))
    const room: Room = {
      id: randomUUID(), code, mode: opponent ? 'public' : 'private', settings, host: 0,
      slots: [host, opponent ?? null], teams: [clubs[0]!.id, clubs[1]!.id], ready: [false, false],
      rematch: [false, false], updated: now(), expired: false, match: undefined
    }
    if (code) invitations.set(code, room)
    rooms.add(room)
    host.room = room
    if (opponent) opponent.room = room
    lobby(room)
  }
  function enqueue(guest: Guest, settings: Settings) {
    const key = settingsKey(settings)
    if (guest.room) return
    if (guest.queue === key) return send(guest.peer, { type: 'queue', waiting: true })
    unqueue(guest, false)
    const other = queue.get(key)?.find((g) => g.peer && !g.room)
    if (other) {
      unqueue(other)
      send(guest.peer, { type: 'queue', waiting: false })
      create(other, settings, guest)
    } else {
      guest.queue = key
      queue.set(key, [...(queue.get(key) ?? []), guest])
      send(guest.peer, { type: 'queue', waiting: true })
    }
  }
  function refreshPause(room: Room) {
    room.match?.setPaused(!room.slots.every((g) => !!g?.peer))
  }
  function disconnect(peer: Peer) {
    if (!peers.delete(peer)) return
    const guest = peer.session
    if (!guest || guest.peer !== peer) return
    guest.peer = undefined
    guest.expires = now() + cfg.graceMs
    unqueue(guest, false)
    if (guest.room) {
      guest.room.ready = [false, false]
      guest.room.rematch = [false, false]
      refreshPause(guest.room)
      lobby(guest.room)
    }
  }
  function remove(room: Room) {
    rooms.delete(room)
    if (room.code) invitations.delete(room.code)
    room.match?.dispose()
    for (const guest of room.slots) {
      if (!guest) continue
      guest.room = undefined
      send(guest.peer, { type: 'lobby', lobby: null })
    }
    room.slots = [null, null]
  }
  function leave(guest: Guest, room: Room) {
    const seat = seatOf(room, guest)
    room.slots[seat] = null
    room.ready = [false, false]
    room.rematch = [false, false]
    room.updated = now()
    guest.room = undefined
    send(guest.peer, { type: 'lobby', lobby: null })
    if (room.slots.every((slot) => !slot)) return remove(room)
    if (room.match) {
      room.match.abandon()
      room.expired = true
    }
    if (room.host === seat) room.host = seat === 0 ? 1 : 0
    lobby(room)
  }
  function start(room: Room) {
    if (!room.slots.every((g) => !!g?.peer)) return
    room.match?.dispose()
    room.match = new OnlineMatch(room.teams, room.settings, (seat, msg) => {
      if (msg.type === 'ack' && !msg.accepted) stats.rejected++
      if (seat === 0 && msg.type === 'complete') {
        stats.completed++
        room.updated = now()
      }
      send(room.slots[seat]?.peer, msg)
    }, room.opening)
    room.rematch = [false, false]
    room.updated = now()
    lobby(room)
    for (const seat of seats) room.match.resync(seat)
  }
  function receive(peer: Peer, m: ClientMessage) {
    if (m.type === 'hello') return welcome(peer, m.resume)
    const guest = peer.session
    if (!guest) return error(peer, 'session', 'Connect a guest session first')
    const room = guest.room
    if (m.type === 'ping') return send(peer, { type: 'pong', id: m.id, tick: room?.match?.tick ?? null })
    if (m.type === 'cancelQueue') return unqueue(guest)
    if (m.type === 'resync') {
      if (room) {
        lobby(room)
        room.match?.resync(seatOf(room, guest))
      } else send(peer, { type: 'lobby', lobby: null })
      return
    }
    if (m.type === 'queue' || m.type === 'create' || m.type === 'join') {
      if (room) {
        if (m.type === 'join' && room.code === m.code) return lobby(room)
        return error(peer, 'membership', 'Leave your room first')
      }
      if (m.type === 'queue') return enqueue(guest, m.settings)
      if (m.type === 'create') {
        unqueue(guest)
        return create(guest, m.settings)
      }
      if (m.type !== 'join') return
      const found = invitations.get(m.code)
      const i = found?.slots[0] === null ? 0 : 1
      if (!found || found.match || found.slots[i]) return error(peer, 'invitation', 'Room unavailable')
      unqueue(guest)
      found.slots[i] = guest
      guest.room = found
      found.ready = [false, false]
      found.updated = now()
      return lobby(found)
    }
    if (!room) return error(peer, 'membership', 'Join a room first')
    const seat = seatOf(room, guest)
    if (m.type === 'leave') return leave(guest, room)
    if (m.type === 'command') {
      const match = room.match
      if (!match || m.seq <= guest.seq) {
        stats.rejected++
        return send(peer, { type: 'ack', id: m.id, seq: m.seq, tick: match?.tick ?? 0, accepted: false, reason: 'Stale sequence or match' })
      }
      guest.seq = m.seq
      if (m.match === match.id && m.delivery === match.delivery && m.phase === match.g.phase) room.updated = now()
      return match.command(seat, m)
    }
    if (m.type === 'replay') {
      if (m.match !== room.match?.id || !room.match.replay(seat, m.clip))
        return error(peer, 'replay', 'Replay unavailable')
      return
    }
    if (m.type === 'rematch') {
      if (!room.match?.complete || room.expired || !room.slots.every((g) => !!g?.peer))
        return error(peer, 'rematch', 'Rematch unavailable')
      room.rematch[seat] = true
      if (!room.rematch.every(Boolean)) return lobby(room)
      const first = room.match.g.snapshot.innings[0]?.batting
      room.opening = first === room.teams[0] ? 1 : 0
      return start(room)
    }
    if (room.match) return error(peer, 'locked', 'Match settings are locked')
    if (m.type === 'configure') {
      if (seat !== room.host || room.mode !== 'private') return error(peer, 'permission', 'Only the private-room host can configure the match')
      room.settings = m.settings
      room.ready = [false, false]
    } else if (m.type === 'team') {
      if (room.teams[seat === 0 ? 1 : 0] === m.team && room.slots[seat === 0 ? 1 : 0])
        return error(peer, 'team', 'Choose a different franchise')
      room.teams[seat] = m.team
      room.ready[seat] = false
    } else if (m.type === 'ready') {
      if (m.value && (!room.slots.every((g) => !!g?.peer) || room.teams[0] === room.teams[1]))
        return error(peer, 'ready', 'Two connected players with distinct franchises are required')
      room.ready[seat] = m.value
      if (room.ready.every(Boolean)) return start(room)
    }
    room.updated = now()
    lobby(room)
  }
  let nextSweep = 0
  function step(at = now(), count = 1) {
    const sweep = cfg.manual || at >= nextSweep
    for (const room of rooms) {
      if (room.match && !room.match.complete && !room.match.paused) {
        const started = performance.now()
        for (let i = 0; i < count && !room.match.complete; i++) {
          room.match.step()
          stats.ticks++
        }
        stats.tickCpuMs += performance.now() - started
      }
      if (sweep && at - room.updated >= cfg.idleMs) {
        room.match?.abandon()
        remove(room)
      }
    }
    if (!sweep) return
    nextSweep = at + 250
    for (const [token, session] of tokens) if (session.expires <= at) {
      tokens.delete(token)
      if (session.room) leave(session, session.room)
    }
    for (const peer of peers) if (!peer.session && at - peer.joined > 5000) peer.socket.close(1008)
  }
  let previous = performance.now()
  let lag = 0
  const scheduler = cfg.manual ? undefined : setInterval(() => {
    const at = performance.now()
    lag += at - previous
    previous = at
    const count = Math.min(12, Math.floor(lag / stepMs))
    if (lag >= stepMs * 13) {
      stats.slowFrames++
      lag %= stepMs
    } else lag -= count * stepMs
    if (count) step(now(), count)
  }, 4)
  const heartbeat = cfg.manual ? undefined : setInterval(() => {
    for (const peer of peers) {
      if (!peer.alive) peer.socket.terminate()
      else if (peer.socket.readyState === WebSocket.OPEN) {
        peer.alive = false
        peer.socket.ping()
      }
    }
  }, 5000)
  async function close() {
    clearInterval(scheduler)
    clearInterval(heartbeat)
    for (const room of rooms) remove(room)
    for (const peer of peers) peer.socket.terminate()
    peers.clear()
    tokens.clear()
    queue.clear()
    wss.close()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
  return { server, metrics, close, step }
}
