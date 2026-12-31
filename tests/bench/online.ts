import { WebSocket } from 'ws'
import type { AddressInfo } from 'node:net'
import { onlineServer } from '../../server/hub'
import { decodeClient, defaultSettings, type ServerMessage, type Snapshot } from '../../src/core/online/protocol'
import { Frames } from '../../src/core/online/frames'

const origin = 'http://127.0.0.1:4174'
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const quantile = (samples: number[], p: number) => {
  const sorted = samples.slice().sort((a, b) => a - b)
  return Number((sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0).toFixed(2))
}
async function boot(maxClients: number) {
  const host = onlineServer({ maxClients, maxPerIp: maxClients, origins: [origin] })
  await new Promise<void>((resolve) => host.server.listen(0, '127.0.0.1', resolve))
  const url = 'ws://127.0.0.1:' + (host.server.address() as AddressInfo).port + '/online'
  return { ...host, url }
}
async function client(url: string, delay = 0, jitter = false, drop = false, resume?: string) {
  const ws = new WebSocket(url, { origin })
  await new Promise<void>((resolve, reject) => {
    ws.once('open', resolve)
    ws.once('error', reject)
  })
  let snapshot: Snapshot | undefined
  let receipt = 0
  let received = 0
  let token = ''
  let lastPose: Float32Array | undefined
  let i = 0
  const frames = new Frames()
  const corrections: number[] = []
  const arrival: number[] = []
  const ping = new Map<number, number>()
  const rtt: number[] = []
  const listeners = new Map<ServerMessage['type'], ((m: ServerMessage) => void)[]>()
  function deliver(message: ServerMessage, sent: number) {
    const at = performance.now()
    if (message.type === 'start') frames.reset(message.match)
    if (message.type === 'session') token = message.token
    if (message.type === 'snapshot' && frames.push(message.state, at)) {
      snapshot = message.state
      receipt = at
      arrival.push(at - sent)
      if (snapshot.phase === 'Batting' || snapshot.phase === 'Fielding') {
        const pose = frames.pose(at)?.pose
        if (lastPose && pose) corrections.push(Math.hypot(pose[0]! - lastPose[0]!, pose[1]! - lastPose[1]!, pose[2]! - lastPose[2]!))
        lastPose = pose
      } else lastPose = undefined
    }
    if (message.type === 'pong') {
      const start = ping.get(message.id)
      if (start !== undefined) rtt.push(at - start)
    }
    for (const fn of listeners.get(message.type) ?? []) fn(message)
  }
  ws.on('message', (data) => {
    const message = JSON.parse(String(data)) as ServerMessage
    const at = performance.now()
    const number = ++i
    if (message.type === 'snapshot') {
      if (drop && ++received % 8 === 0) return
      if (delay) {
        setTimeout(() => deliver(message, at), Math.max(0, delay / 2 + (jitter ? (number % 5 - 2) * 14 : 0)))
        return
      }
    }
    if (message.type === 'pong' && delay) {
      setTimeout(() => deliver(message, at), delay / 2)
      return
    }
    deliver(message, at)
  })
  function until<K extends ServerMessage['type']>(type: K) {
    return new Promise<Extract<ServerMessage, { type: K }>>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('No ' + type)), 5000)
      const listener = (msg: ServerMessage) => {
        clearTimeout(timer)
        listeners.set(type, listeners.get(type)!.filter((fn) => fn !== listener))
        resolve(msg as Extract<ServerMessage, { type: K }>)
      }
      listeners.set(type, [...(listeners.get(type) ?? []), listener])
    })
  }
  function send(message: object) {
    ws.send(JSON.stringify({ v: 1, ...message }))
  }
  const connected = until('session')
  send({ type: 'hello', ...(resume ? { resume } : {}) })
  await connected
  return {
    send, until, frames, arrival, rtt, corrections,
    get snapshot() { return snapshot },
    get receivedAt() { return receipt },
    get token() { return token },
    probe(id: number) {
      ping.set(id, performance.now())
      setTimeout(() => send({ type: 'ping', id }), delay / 2)
    },
    close: () => new Promise<void>((resolve) => { ws.once('close', () => resolve()); ws.close() })
  }
}
type Client = Awaited<ReturnType<typeof client>>
async function room(a: Client, b: Client) {
  const lobby = a.until('lobby')
  a.send({ type: 'create', settings: defaultSettings })
  const { lobby: la } = await lobby
  const join = b.until('lobby')
  b.send({ type: 'join', code: la!.code })
  await join
  const starts = [a.until('start'), b.until('start')]
  a.send({ type: 'ready', value: true })
  b.send({ type: 'ready', value: true })
  await Promise.all(starts)
}
function command(client: Client, seq: number, action: object, addedTicks = 1) {
  const state = client.snapshot!
  client.send({ type: 'command', match: state.match, phase: state.phase, delivery: state.delivery,
    tick: state.tick + addedTicks, seq, id: 'bench-' + seq, action })
}

for (const size of [1, 8, 32]) {
  globalThis.gc?.()
  const initial = process.memoryUsage().heapUsed
  const host = await boot(size * 2)
  const clients = await Promise.all(Array.from({ length: size * 2 }, () => client(host.url)))
  await Promise.all(Array.from({ length: size }, (_, n) => room(clients[n * 2]!, clients[n * 2 + 1]!)))
  await wait(250)
  for (let i = 0; i < clients.length; i += 2) {
    const a = clients[i]!
    const b = clients[i + 1]!
    command(a.snapshot?.toss === 0 ? a : b, 1, { kind: 'toss', choice: 'bat' }, 6)
  }
  await wait(150)
  for (let i = 0; i < clients.length; i += 2) {
    const a = clients[i]!
    const b = clients[i + 1]!
    const bowler = a.snapshot?.batting === 0 ? b : a
    command(bowler, 2, { kind: 'start' }, 6)
  }
  const before = host.metrics()
  const begin = performance.now()
  await wait(3000)
  const seconds = (performance.now() - begin) / 1000
  const during = host.metrics()
  globalThis.gc?.()
  const retained = process.memoryUsage().heapUsed - initial
  const shutdown = performance.now()
  await host.close()
  console.log(JSON.stringify({
    scenario: 'rooms', rooms: size, clients: clients.length, seconds: +seconds.toFixed(2), ticks: during.ticks - before.ticks,
    snapshots: during.snapshots - before.snapshots,
    msPerRoomTick: +((during.tickCpuMs - before.tickCpuMs) / (during.ticks - before.ticks)).toFixed(5),
    kibPerClientSecond: +((during.bytes - before.bytes) / clients.length / seconds / 1024).toFixed(2),
    mixedHeapKiBPerRoom: +(retained / size / 1024).toFixed(2), slowFrames: during.slowFrames, rejected: during.rejected,
    shutdownMs: +(performance.now() - shutdown).toFixed(2), after: host.metrics()
  }))
}

for (const [delay, variable, lost] of [[0, false, false], [50, false, false], [100, false, false],
    [200, false, false], [100, true, true]] as const) {
  const host = await boot(4)
  const a = await client(host.url)
  const b = await client(host.url, delay, variable, lost)
  await room(a, b)
  await wait(300)
  const guestBat = b.snapshot?.toss === 1
  command(guestBat ? b : a, 1, { kind: 'toss', choice: guestBat ? 'bat' : 'bowl' }, 24)
  await wait(450)
  const feedback: number[] = []
  let rejects = 0
  for (let i = 0; i < 12; i++) {
    const id = 10 + i
    b.probe(id)
    const at = performance.now()
    const next = b.until('ack')
    await wait(delay / 2)
    command(b, id, { kind: 'stroke', value: i % 5 }, Math.min(36, Math.ceil((performance.now() - b.receivedAt + delay) * 0.12)))
    const ack = await next
    await wait(delay / 2)
    feedback.push(performance.now() - at)
    if (!ack.accepted) rejects++
  }
  const launch = a.until('ack')
  command(a, 20, { kind: 'start' }, 6)
  await launch
  await wait(900)
  command(a, 21, { kind: 'release' }, 5)
  await wait(800)
  const token = b.token
  await b.close()
  const reconnect = performance.now()
  const resumed = await client(host.url, 0, false, false, token)
  // The resync follows the session negotiation in the same WebSocket sequence.
  for (let i = 0; i < 100 && !resumed.snapshot; i++) await wait(2)
  console.log(JSON.stringify({
    scenario: 'latency', rttInjected: delay, applicationJitter: variable, skippedSnapshots: lost,
    commands: feedback.length, rejected: rejects, rttP50: quantile(b.rtt, 0.5), rttP95: quantile(b.rtt, 0.95),
    arrivalP50: quantile(b.arrival, 0.5), arrivalP95: quantile(b.arrival, 0.95),
    feedbackP50: quantile(feedback, 0.5), feedbackP95: quantile(feedback, 0.95), jitterEstimateMs: +b.frames.jitter.toFixed(2),
    outOfOrder: b.frames.dropped, movingPoseP95Meters: quantile(b.corrections, 0.95),
    authoritativeCorrections: 0, reconnectionAndSnapshotMs: +(performance.now() - reconnect).toFixed(2)
  }))
  await host.close()
}

const packet = JSON.stringify({ v: 1, type: 'command', match: 'online-00000000-0000-4000-8000-000000000000',
  seq: 1, id: 'benchmark', tick: 20, phase: 'Prepare', delivery: '', action: { kind: 'target', x: 0.5, z: -5 } })
for (let n = 0; n < 5000; n++) decodeClient(packet, packet.length)
const started = performance.now()
let count = 0
for (let n = 0; n < 100_000; n++) if ('message' in decodeClient(packet, packet.length)) count++
console.log(JSON.stringify({ scenario: 'decode', packets: count, microseconds: +((performance.now() - started) / 100).toFixed(3) }))
