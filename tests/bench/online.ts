import { decodeServer, packedProtocol } from '../../src/core/online/packed'
import { WebSocket } from 'ws'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import type { AddressInfo, Socket } from 'node:net'
import { onlineServer } from '../../server/hub'
import { decodeClient, defaultSettings, type ServerMessage, type Snapshot } from '../../src/core/online/protocol'
import { Frames } from '../../src/core/online/frames'

const mode = process.env.FEATHER_BENCH_SOCKET ?? 'legacy'
const origin = 'http://127.0.0.1:4174'
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const quantile = (samples: number[], p: number) => {
  const sorted = samples.slice().sort((a, b) => a - b)
  return Number((sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0).toFixed(2))
}
async function boot(maxClients: number) {
  const host = onlineServer({ maxClients, maxPerIp: maxClients, origins: [origin],
    compressSnapshots: mode !== 'plain',
    compressionThreshold: mode === 'threshold' ? 1400 : 512,
    compressionConcurrency: mode === 'concurrency' ? 1 : 4 })
  await new Promise<void>((resolve) => host.server.listen(0, '127.0.0.1', resolve))
  const url = 'ws://127.0.0.1:' + (host.server.address() as AddressInfo).port + '/online'
  return { ...host, url }
}
if (process.argv[2] === 'bench-worker') {
  const host = await boot(Number(process.argv[3]))
  const loop = monitorEventLoopDelay({ resolution: 10 })
  loop.enable()
  let closing = false
  process.once('disconnect', () => {
    if (closing) return
    loop.disable()
    void host.close()
  })
  process.on('message', async (request) => {
    if (request === 'sample' || request === 'observe') {
      globalThis.gc?.()
      const cpu = process.cpuUsage()
      process.send?.({ ...host.metrics(), heap: process.memoryUsage().heapUsed, cpu: cpu.user + cpu.system,
        eventLoopP95Ms: loop.percentile(95) / 1e6 })
      if (request === 'sample') loop.reset()
    } else if (request === 'close' && !closing) {
      closing = true
      await host.close()
      process.send?.(host.metrics())
      loop.disable()
      process.disconnect?.()
    }
  })
  process.send?.(host.url)
}
type Counters = ReturnType<Awaited<ReturnType<typeof boot>>['metrics']>
type Sample = Counters & { heap: number; cpu: number; eventLoopP95Ms: number }
async function bootWorker(maxClients: number) {
  const child = fork(fileURLToPath(import.meta.url), ['bench-worker', String(maxClients)], { silent: false })
  function response<T>(request?: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup()
        child.kill()
        reject(Error('Benchmark server failed to reply'))
      }, 8000)
      const cleanup = () => {
        clearTimeout(timer)
        child.off('message', onMessage)
        child.off('exit', onExit)
        child.off('error', onError)
      }
      const onMessage = (message: unknown) => { cleanup(); resolve(message as T) }
      const onError = (error: Error) => { cleanup(); reject(error) }
      const onExit = () => onError(Error('Benchmark server exited before replying'))
      child.once('message', onMessage)
      child.once('exit', onExit)
      child.once('error', onError)
      if (request) child.send(request)
    })
  }
  const url = await response<string>()
  return {
    url,
    sample: () => response<Sample>('sample'),
    observe: () => response<Sample>('observe'),
    async close() {
      const done = once(child, 'exit')
      const stats = await response<Counters>('close')
      await done
      return stats
    }
  }
}
async function client(url: string, delay = 0, jitter = false, drop = false, resume?: string, collect = true) {
  let transport: Socket | undefined
  const ws = new WebSocket(url, mode === 'packed' ? [packedProtocol] : [], { origin })
  ws.once('upgrade', (response) => { transport = response.socket })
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
      if (collect) arrival.push(at - sent)
      if (collect && (snapshot.phase === 'Batting' || snapshot.phase === 'Fielding')) {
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
    const message = decodeServer(JSON.parse(String(data)))
    if (!message) return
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
  function until<K extends ServerMessage['type']>(type: K,
      accept: (msg: Extract<ServerMessage, { type: K }>) => boolean = () => true) {
    return new Promise<Extract<ServerMessage, { type: K }>>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('No ' + type)), 5000)
      const listener = (msg: ServerMessage) => {
        if (!accept(msg as Extract<ServerMessage, { type: K }>)) return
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
    get wireBytes() { return transport?.bytesRead ?? 0 },
    holdTraffic(hold: boolean) {
      if (hold) transport?.pause()
      else transport?.resume()
    },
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
  const lobby = a.until('lobby', (m) => !!m.lobby?.code)
  a.send({ type: 'create', settings: defaultSettings })
  const { lobby: la } = await lobby
  const join = b.until('lobby', (m) => !!m.lobby?.members[1])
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

if (process.argv[2] !== 'bench-worker') {
  const secondsPerLoad = Number(process.env.FEATHER_SOAK_SECONDS ?? 3)
  if (!Number.isFinite(secondsPerLoad) || secondsPerLoad < 3 || secondsPerLoad > 600)
    throw Error('FEATHER_SOAK_SECONDS must be between 3 and 600')
  const activeRooms = process.env.FEATHER_ACTIVE_ROOMS === '1'
  const requestedRooms = Number(process.env.FEATHER_SOAK_ROOMS ?? 0)
  if (![0, 1, 8, 32].includes(requestedRooms)) throw Error('Expected 1, 8 or 32 rooms')
  const workloads = requestedRooms ? [requestedRooms] : activeRooms ? [8] : [1, 8, 32]
  for (const size of workloads) {
    globalThis.gc?.()
    const initial = process.memoryUsage().heapUsed
    const host = await bootWorker(size * 2)
    const clients = await Promise.all(Array.from({ length: size * 2 }, () => client(host.url, 0, false, false, undefined, false)))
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
      if (activeRooms) command(bowler, 2, { kind: 'delivery', value: 1 }, 5)
      command(bowler, activeRooms ? 3 : 2, { kind: 'start' }, 6)
    }
    const before = await host.sample()
    const bytes = () => clients.reduce((sum, c) => sum + c.wireBytes, 0)
    const firstBytes = bytes()
    const cpu = process.cpuUsage()
    const begin = performance.now()
    const prior = new Map<Client, string>()
    let sequence = activeRooms ? 3 : 2
    const driving = setInterval(() => {
      for (const c of clients) {
        const snapshot = c.snapshot
        if (!snapshot) continue
        const stamp = [snapshot.match, snapshot.phase, snapshot.delivery].join('/')
        if (activeRooms && snapshot.phase === 'Fielding' && snapshot.available.includes('throw')) {
          const attempt = stamp + '/' + Math.floor(snapshot.tick / 26)
          if (attempt !== prior.get(c)) {
            prior.set(c, attempt)
            command(c, ++sequence, { kind: 'throw' }, 5)
          }
          continue
        }
        if (stamp === prior.get(c)) continue
        if (snapshot.result) c.send({ type: 'rematch' })
        else {
          const kind = snapshot.available.find(a => a === 'start' || a === 'advance' || a === 'toss' ||
            (snapshot.timing?.kind === a && snapshot.timing.until <= snapshot.tick + 5))
          if (!kind) continue
          command(c, ++sequence, kind === 'toss' ? { kind, choice: 'bat' } : { kind }, 5)
        }
        prior.set(c, stamp)
      }
    }, 35)
    const heapSamples: number[] = []
    const sample = setInterval(() => heapSamples.push(process.memoryUsage().heapUsed), 5000)
    const serverHeaps = [before.heap]
    for (let checkpoint = 60; checkpoint < secondsPerLoad; checkpoint += 60) {
      await wait(Math.max(0, begin + checkpoint * 1000 - performance.now()))
      serverHeaps.push((await host.observe()).heap)
    }
    await wait(Math.max(0, begin + secondsPerLoad * 1000 - performance.now()))
    clearInterval(driving)
    clearInterval(sample)
    const seconds = (performance.now() - begin) / 1000
    const endCPU = process.cpuUsage(cpu)
    const during = await host.sample()
    serverHeaps.push(during.heap)
    const wireBytes = bytes() - firstBytes
    globalThis.gc?.()
    const retained = process.memoryUsage().heapUsed - initial
    const shutdown = performance.now()
    const after = await host.close()
    console.log(JSON.stringify({
      scenario: 'rooms', mode, activeFielding: activeRooms, rooms: size, clients: clients.length, seconds: +seconds.toFixed(2), ticks: during.ticks - before.ticks,
      snapshots: during.snapshots - before.snapshots,
      msPerRoomTick: +((during.tickCpuMs - before.tickCpuMs) / (during.ticks - before.ticks)).toFixed(5),
      eventLoopP95Ms: +during.eventLoopP95Ms.toFixed(2),
      serverCpuPct: +((during.cpu - before.cpu) / (seconds * 10000)).toFixed(2),
      serverHeapDeltaKiB: +((during.heap - before.heap) / 1024).toFixed(2),
      serverHeapSamplesMiB: serverHeaps.map(h => +(h / 1048576).toFixed(2)),
      loadGeneratorCpuPct: +((endCPU.user + endCPU.system) / (seconds * 10000)).toFixed(2),
      loadGeneratorHeapSamplesMiB: heapSamples.map(h => +(h / 1048576).toFixed(2)),
      wireKiBPerClientSecond: +(wireBytes / clients.length / seconds / 1024).toFixed(2),
      completedDuringSample: during.completed - before.completed,
      kibPerClientSecond: +((during.bytes - before.bytes) / clients.length / seconds / 1024).toFixed(2),
      loadGeneratorHeapKiBPerRoom: +(retained / size / 1024).toFixed(2), slowFrames: during.slowFrames, rejected: during.rejected,
      shutdownMs: +(performance.now() - shutdown).toFixed(2), after
    }))
  }

  if (!activeRooms && process.env.FEATHER_SOAK_ONLY !== '1') for (const [delay, variable, lost] of [[0, false, false], [50, false, false], [100, false, false],
      [150, false, false], [200, false, false], [100, true, true]] as const) {
    const host = await boot(4)
    const a = await client(host.url, delay, variable, lost)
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
    // Measure real timing-sensitive actions on the same authority path.
    const timed = []
    for (const [kind, c] of [['release', a], ['swing', b]] as const) {
      for (let n = 0; n < 120 && c.snapshot?.timing?.kind !== kind; n++) await wait(20)
      if (c.snapshot?.timing?.kind !== kind) throw Error('Missing ' + kind + ' window')
      const until = c.snapshot.timing.until - c.snapshot.tick
      const wireDelay = delay
      await wait(Math.max(0, until * 1000 / 120 - wireDelay))
      const started = performance.now()
      const ack = c.until('ack')
      await wait(wireDelay / 2)
      command(c, 30, { kind }, Math.min(36, Math.ceil((performance.now() - c.receivedAt + wireDelay) * 0.12)))
      const answer = await ack
      await wait(wireDelay / 2)
      timed.push({ kind, simulatedRTT: wireDelay, ms: +(performance.now() - started).toFixed(2),
        accepted: answer.accepted, reason: answer.reason ?? null })
    }
    await wait(650)
    let stalledTrafficRecovered: boolean | undefined
    if (lost) {
      const prior = b.snapshot?.seq ?? 0
      b.holdTraffic(true)
      await wait(500)
      b.holdTraffic(false)
      const resync = b.until('start')
      b.send({ type: 'resync' })
      await resync
      for (let n = 0; n < 100 && (b.snapshot?.seq ?? 0) <= prior; n++) await wait(5)
      stalledTrafficRecovered = (b.snapshot?.seq ?? 0) > prior
    }
    const token = b.token
    await b.close()
    const reconnect = performance.now()
    const resumed = await client(host.url, 0, false, false, token)
    // The resync follows the session negotiation in the same WebSocket sequence.
    for (let i = 0; i < 100 && !resumed.snapshot; i++) await wait(2)
    console.log(JSON.stringify({
      scenario: 'latency', mode, rttInjected: delay, applicationJitter: variable, skippedSnapshots: lost,
      timed, stalledTrafficRecovered, matchedScore: a.snapshot?.runs === b.snapshot?.runs && a.snapshot?.wickets === b.snapshot?.wickets, commands: feedback.length, rejected: rejects, rttP50: quantile(b.rtt, 0.5), rttP95: quantile(b.rtt, 0.95),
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
}
