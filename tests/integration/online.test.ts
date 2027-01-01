import { decodeServer, encodeSnapshot, packedProtocol } from '../../src/core/online/packed'
import { afterEach, describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import type { AddressInfo } from 'node:net'
import { snapshotBackpressure } from '../../server/backpressure'
import { onlineServer } from '../../server/hub'
import { OnlineMatch, type Out } from '../../server/match'
import { decodeClient, defaultSettings, type ClientMessage, type MatchAction, type ServerMessage } from '../../src/core/online/protocol'
import { Frames } from '../../src/core/online/frames'
import { clubs } from '../../src/core/teams/clubs'
import { centreTick } from '../../src/core/bowling'

type ClientOut = ClientMessage extends infer M ? M extends ClientMessage ? Omit<M, 'v'> : never : never
const origin = 'http://127.0.0.1:4174'
const phases = (phase: string) => (m: ServerMessage) => m.type === 'snapshot' && m.state.phase === phase
const team = (i: number) => clubs[i]!.id
const timers = new Set<ReturnType<typeof onlineServer>>()
afterEach(async () => {
  await Promise.all([...timers].map((server) => server.close()))
  timers.clear()
})
async function host() {
  let at = 10_000
  const server = onlineServer({ manual: true, clock: () => at, graceMs: 1000, origins: [origin] })
  timers.add(server)
  await new Promise<void>((done) => server.server.listen(0, '127.0.0.1', done))
  const port = (server.server.address() as AddressInfo).port
  function step(count = 1, ms = count * 8) {
    at += ms
    server.step(at, count)
  }
  const connect = async (perMessageDeflate = true, protocol?: string) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/online', protocol ? [protocol] : [], { origin, perMessageDeflate })
    const messages: ServerMessage[] = []
    let wake: (() => void) | undefined
    ws.on('message', (data) => {
      const decoded = decodeServer(JSON.parse(String(data)))
      if (decoded) messages.push(decoded)
      wake?.()
    })
    await new Promise<void>((resolve) => ws.once('open', resolve))
    function send(m: ClientOut) { ws.send(JSON.stringify({ v: 1, ...m })) }
    async function until<K extends ServerMessage['type']>(type: K,
      predicate: (m: Extract<ServerMessage, { type: K }>) => boolean = () => true) {
      for (;;) {
        const index = messages.findIndex((m) => m.type === type &&
          predicate(m as Extract<ServerMessage, { type: K }>))
        if (index >= 0) return messages.splice(index, 1)[0] as Extract<ServerMessage, { type: K }>
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('Waiting for ' + type)), 2000)
          wake = () => { clearTimeout(timer); wake = undefined; resolve() }
        })
      }
    }
    async function sync() {
      send({ type: 'ping', id: 42 })
      await until('pong', (m) => m.id === 42)
    }
    function leave() { return new Promise<void>((done) => { ws.once('close', () => done()); ws.close() }) }
    return { ws, send, until, sync, leave }
  }
  return { connect, step, metrics: server.metrics, port }
}
type Client = Awaited<ReturnType<Awaited<ReturnType<typeof host>>['connect']>>
async function hello(client: Client) {
  client.send({ type: 'hello' })
  return client.until('session')
}
async function privateRoom(a: Client, b: Client) {
  await Promise.all([hello(a), hello(b)])
  a.send({ type: 'create', settings: defaultSettings })
  const code = (await a.until('lobby', (m) => !!m.lobby)).lobby!.code!
  b.send({ type: 'join', code })
  await b.until('lobby', (m) => !!m.lobby)
  await a.until('lobby', (m) => !!m.lobby?.members[1])
  return code
}
async function ready(a: Client, b: Client) {
  a.send({ type: 'ready', value: true })
  b.send({ type: 'ready', value: true })
  const [x, y] = await Promise.all([a.until('start'), b.until('start')])
  expect(x.match).toBe(y.match)
  return x.match
}

describe('online transport and lobby', () => {
  it('validates version, size, identifiers, intent shape and settings', () => {
    expect(decodeClient('{"v":2,"type":"hello"}', 22)).toEqual({ error: 'version' })
    expect(decodeClient('{', 1)).toEqual({ error: 'malformed' })
    expect(decodeClient('{}', 4097)).toEqual({ error: 'oversized' })
    for (const input of [
      { type: 'hello', score: 99 }, { type: 'ready', value: 1 }, { type: 'join', code: '00001234' },
      { type: 'team', team: '__proto__' }, { type: 'configure', settings: { ...defaultSettings, format: 'Unknown' } },
      { type: 'command', match: 'bad', seq: -1, id: '?', tick: 0, phase: 'Batting', delivery: '', action: { kind: 'claim' } }
    ]) expect(decodeClient(JSON.stringify({ v: 1, ...input }), 100)).toEqual({ error: 'malformed' })
  })
  it('negotiates guest sessions and denies room and transport operations without authorization', async () => {
    const server = await host()
    const res = await fetch('http://127.0.0.1:' + server.port + '/health')
    expect(await res.json()).toEqual({ status: 'ok', protocol: 1 })
    const closed = new Promise<number>((resolve) => {
      const ws = new WebSocket('ws://127.0.0.1:' + server.port + '/online', { origin: 'https://example.invalid' })
      ws.on('error', () => {})
      ws.once('close', resolve)
    })
    expect(await closed).not.toBe(1000)
    const a = await server.connect()
    a.send({ type: 'create', settings: defaultSettings })
    expect((await a.until('error')).code).toBe('session')
    const guest = await hello(a)
    expect(guest.session).not.toBe(guest.connection)
    expect(guest.token).toHaveLength(43)
    a.send({ type: 'team', team: team(4) })
    expect((await a.until('error')).code).toBe('membership')
  })
  it('closes incompatible and oversized packets at the transport boundary', async () => {
    const server = await host()
    const unknown = await server.connect()
    unknown.ws.send(JSON.stringify({ v: 2, type: 'hello' }))
    expect((await unknown.until('error')).code).toBe('version')
    const big = await server.connect()
    const closed = new Promise<number>((resolve) => big.ws.once('close', resolve))
    big.ws.send(' '.repeat(4097))
    expect(await closed).toBe(1009)
  })
  it('supports private codes, idempotent joins, host permissions, and distinct franchises', async () => {
    const server = await host()
    const a = await server.connect()
    const b = await server.connect()
    const code = await privateRoom(a, b)
    expect(code).toMatch(/^[A-Z2-9]{8}$/)
    b.send({ type: 'join', code })
    expect((await b.until('lobby', (m) => !!m.lobby)).lobby?.seat).toBe(1)
    b.send({ type: 'configure', settings: { ...defaultSettings, format: 'Short Match' } })
    expect((await b.until('error')).code).toBe('permission')
    b.send({ type: 'team', team: team(0) })
    expect((await b.until('error')).code).toBe('team')
    b.send({ type: 'team', team: team(3) })
    const changed = await a.until('lobby', (m) => m.lobby?.members[1]?.team === team(3))
    expect(changed.lobby?.members[0]?.team).toBe(team(0))
    expect(JSON.stringify(changed)).not.toMatch(/["]token["]/)
    await ready(a, b)
  })
  it('matches only compatible settings and removes duplicate and cancelled requests', async () => {
    const server = await host()
    const a = await server.connect()
    const b = await server.connect()
    await Promise.all([hello(a), hello(b)])
    for (let n = 0; n < 2; n++) {
      a.send({ type: 'queue', settings: defaultSettings })
      expect((await a.until('queue')).waiting).toBe(true)
    }
    b.send({ type: 'queue', settings: { ...defaultSettings, format: 'Feather T20' } })
    expect((await b.until('queue')).waiting).toBe(true)
    expect(server.metrics().rooms).toBe(0)
    a.send({ type: 'cancelQueue' })
    expect((await a.until('queue')).waiting).toBe(false)
    a.send({ type: 'queue', settings: { ...defaultSettings, format: 'Feather T20' } })
    expect((await a.until('lobby', (m) => !!m.lobby)).lobby?.mode).toBe('public')
    expect((await b.until('lobby', (m) => !!m.lobby)).lobby?.code).toBeNull()
    await ready(a, b)
  })
  it('keeps negotiated and plain clients synchronized through resync', async () => {
    const server = await host()
    const a = await server.connect()
    const b = await server.connect(false)
    expect(a.ws.extensions).toContain('permessage-deflate')
    expect(b.ws.extensions).toBe('')
    await privateRoom(a, b)
    const match = await ready(a, b)
    const first = (await a.until('snapshot')).state
    await b.until('snapshot')
    const toss = first.toss === 0 ? a : b
    toss.send({
      type: 'command', match, seq: 1, id: 'toss', tick: first.tick + 1,
      phase: first.phase, delivery: first.delivery, action: { kind: 'toss', choice: 'bat' }
    })
    await toss.sync()
    server.step()
    const compressed = (await a.until('snapshot', (m) => m.state.innings === 1)).state
    const plain = (await b.until('snapshot', (m) => m.state.innings === 1)).state
    expect(plain.frame).toEqual(compressed.frame)
    expect(plain.runs).toBe(compressed.runs)
    expect(plain.own).not.toEqual(compressed.own)
    b.send({ type: 'resync' })
    const restored = (await b.until('snapshot', (m) => m.state.seq > plain.seq)).state
    expect(restored.frame).toEqual(plain.frame)
  })
  it('negotiates compact snapshots and preserves the exact decimal pose across a full resync', async () => {
    const server = await host()
    const compact = await server.connect(true, packedProtocol)
    const legacy = await server.connect()
    expect(compact.ws.protocol).toBe(packedProtocol)
    await privateRoom(compact, legacy)
    const match = await ready(compact, legacy)
    const initial = (await compact.until('snapshot')).state
    const toss = initial.toss === 0 ? compact : legacy
    toss.send({ type: 'command', match, seq: 1, id: 'toss', tick: initial.tick + 1,
      phase: initial.phase, delivery: initial.delivery, action: { kind: 'toss', choice: 'bat' } })
    await toss.sync()
    server.step()
    const packed = (await compact.until('snapshot', m => m.state.innings === 1)).state
    const plain = (await legacy.until('snapshot', m => m.state.innings === 1)).state
    expect(packed.frame).toEqual(plain.frame)
    expect(packed.players).toEqual(plain.players)
    expect(packed.own).not.toEqual(plain.own)
    expect(decodeServer(encodeSnapshot(packed))).toEqual({ v: 1, type: 'snapshot', state: packed })
    expect(JSON.stringify(encodeSnapshot(packed)).length).toBeLessThan(JSON.stringify(packed).length)
    const precise = { ...packed, frame: packed.frame.map((n, i) => i === 0 ? -24576.0001 : n) }
    expect(decodeServer(encodeSnapshot(precise))).toEqual({ v: 1, type: 'snapshot', state: precise })
    compact.send({ type: 'resync' })
    const next = await compact.until('snapshot', m => m.state.seq > packed.seq)
    expect(next.state.frame).toEqual(plain.frame)
  })
  it('bounds slow-client queues while allowing control and recovery messages through', () => {
    expect(snapshotBackpressure(32 * 1024, true)).toBe('send')
    expect(snapshotBackpressure(32 * 1024 + 1, true)).toBe('skip')
    expect(snapshotBackpressure(32 * 1024 + 1, false)).toBe('send')
    expect(snapshotBackpressure(512 * 1024 + 1, true)).toBe('close')
    expect(snapshotBackpressure(512 * 1024 + 1, false)).toBe('close')
  })
  it('rotates reconnect credentials, reserves active players, expires seats and abandons without a winner', async () => {
    const server = await host()
    const a = await server.connect()
    const b = await server.connect()
    const original = await hello(a)
    await hello(b)
    a.send({ type: 'create', settings: defaultSettings })
    b.send({ type: 'join', code: (await a.until('lobby', (m) => !!m.lobby)).lobby!.code! })
    await b.until('lobby', (m) => !!m.lobby)
    await ready(a, b)
    const c = await server.connect()
    c.send({ type: 'hello', resume: original.token })
    expect((await c.until('error')).code).toBe('session-active')
    await a.leave()
    const paused = await b.until('snapshot', (m) => m.state.paused)
    server.step(60)
    c.send({ type: 'hello', resume: original.token })
    const resumed = await c.until('session')
    expect(resumed.session).toBe(original.session)
    expect(resumed.token).not.toBe(original.token)
    expect((await c.until('snapshot')).state.tick).toBe(paused.state.tick)
    const later = await server.connect()
    later.send({ type: 'hello', resume: original.token })
    expect((await later.until('error')).code).toBe('resume')
    await c.leave()
    await b.until('snapshot', (m) => m.state.paused)
    server.step(1, 1001)
    expect((await b.until('complete')).result).toMatchObject({ kind: 'abandoned', winner: null })
    later.send({ type: 'hello', resume: resumed.token })
    expect((await later.until('error')).code).toBe('resume')
    b.send({ type: 'leave' })
    await b.sync()
    expect(server.metrics()).toMatchObject({ rooms: 0, active: 0, replayBytes: 0 })
  })
  it('rejects stale sequences and uses approved tick commands over the socket', async () => {
    const server = await host()
    const a = await server.connect()
    const b = await server.connect()
    await privateRoom(a, b)
    const match = await ready(a, b)
    const state = (await a.until('snapshot', phases('Toss'))).state
    const owner = [a, b][state.toss]!
    const other = [b, a][state.toss]!
    const send = (client: Client, seq: number, tick: number, id: string, action: MatchAction) =>
      client.send({ type: 'command', seq, id, match, tick, phase: 'Toss', delivery: '', action })
    send(other, 1, 1, 'other', { kind: 'toss', choice: 'bat' })
    expect((await other.until('ack')).accepted).toBe(false)
    send(owner, 1, 80, 'ahead', { kind: 'toss', choice: 'bat' })
    expect((await owner.until('ack')).reason).toBe('Outside input window')
    send(owner, 1, 1, 'old', { kind: 'toss', choice: 'bat' })
    expect((await owner.until('ack')).reason).toBe('Stale sequence or match')
    send(owner, 2, 1, 'ok', { kind: 'toss', choice: 'bat' })
    send(owner, 3, 1, 'ok', { kind: 'toss', choice: 'bowl' })
    await owner.sync()
    server.step()
    expect((await owner.until('ack', (m) => m.seq === 3)).reason).toBe('Duplicate command')
    expect((await owner.until('ack', (m) => m.seq === 2)).accepted).toBe(true)
    const [left, right] = await Promise.all([a.until('snapshot', phases('Prepare')), b.until('snapshot', phases('Prepare'))])
    expect(left.state.frame).toEqual(right.state.frame)
    expect(left.state.own.aim === null).toBe(right.state.own.aim !== null)
  })
})

describe('authoritative match host', () => {
  it('completes both innings from human intentions and publishes consistent evidence, score and replay', () => {
    const messages: Out[][] = [[], []]
    const match = new OnlineMatch([team(0), team(1)], defaultSettings,
      (seat, m) => messages[seat]!.push(m), undefined, 123)
    let seq = 0
    let runs = 0, fielding = 0, swings = 0
    const command = (seat: 0 | 1, action: MatchAction) => {
      match.command(seat, { type: 'command', match: match.id, seq: ++seq, id: 'n' + seq, tick: match.tick + 1,
        phase: match.g.phase, delivery: match.delivery, action })
    }
    command(match.local.tossOwner, { kind: 'toss', choice: 'bat' })
    match.step()
    const deliveries = new Set<string>()
    for (let i = 0; i < 16000 && !match.complete; i++) {
      const g = match.g
      if (g.phase === 'Prepare') {
        command(match.local.fielding, { kind: 'target', x: 0.12, z: -6 })
        command(match.local.fielding, { kind: 'power' })
        command(match.local.batting, { kind: 'stroke', value: 0 })
        command(match.local.fielding, { kind: 'start' })
      } else if (g.phase === 'Run-up' && g.bowl.state === 'RELEASE_WINDOW' && g.bowl.age === centreTick) {
        command(match.local.fielding, { kind: 'release' })
        deliveries.add(match.delivery)
      } else if (g.phase === 'Batting' && g.shot && g.shot.tick === g.shot.target) {
        command(match.local.batting, { kind: 'swing' })
        swings++
      } else if (g.phase === 'Fielding' && g.field.age === 1) {
        command(match.local.batting, { kind: 'run' })
        command(match.local.fielding, { kind: 'catch' })
        runs++
        fielding++
      } else if (g.phase === 'Review' || g.phase === 'Break') command(match.local.advanceOwner, { kind: 'advance' })
      match.step()
    }
    expect(match.complete).toBe(true)
    expect(swings).toBeGreaterThan(0)
    expect(runs).toBeGreaterThan(0)
    expect(fielding).toBeGreaterThan(0)
    const [a, b] = messages.map((updates) => updates.findLast((m) => m.type === 'card'))
    expect(a).toEqual(b)
    expect(a?.innings).toHaveLength(2)
    expect(a?.innings.map((i) => i.score)).toEqual(match.g.snapshot.innings.map((i) => i.score))
    expect(messages[0]?.some((m) => m.type === 'ack' && m.reason === 'Action unavailable')).toBe(true)
    const clip = a?.clips[0]?.id
    expect(clip && match.replay(0, clip)).toBe(true)
    expect(messages[0]?.at(-1)?.type).toBe('clip')
    expect(deliveries.size).toBeGreaterThan(3)
  })
  it('enforces Power ownership, charge and pause while waiting to release', () => {
    const messages: Out[] = []
    const match = new OnlineMatch(['challengers', 'royals'], { ...defaultSettings, power: true },
      (_seat, m) => messages.push(m), 0, 22)
    match.local.choose(0, 'bat')
    let seq = 0
    const action = (seat: 0 | 1, kind: 'power' | 'start' | 'release') => match.command(seat, {
      type: 'command', match: match.id, seq: ++seq, id: 'power-' + seq, tick: match.tick + 1,
      phase: match.g.phase, delivery: match.delivery, action: { kind }
    })
    action(1, 'start')
    match.step()
    action(1, 'power')
    expect(messages.at(-1)).toMatchObject({ type: 'ack', accepted: false })
    // Seed charge earned in earlier deliveries to isolate authorization for this run-up.
    const meter = match.g.powers.get('royals')!
    meter.resolve('earlier-1', 60)
    meter.resolve('earlier-2', 60)
    action(0, 'power')
    expect(messages.at(-1)).toMatchObject({ type: 'ack', accepted: false })
    action(1, 'power')
    match.setPaused(true)
    expect(messages.some((m) => m.type === 'ack' && m.reason === 'Connection interrupted')).toBe(true)
    const before = match.tick
    match.step()
    expect(match.tick).toBe(before)
    expect(meter.active).toBeUndefined()
    match.setPaused(false)
    action(1, 'power')
    match.step()
    expect(meter.active).toBeDefined()
    for (let n = 0; n < 250; n++) {
      if (match.g.bowl.state === 'RELEASE_WINDOW' && match.g.bowl.age === centreTick) break
      match.step()
    }
    action(1, 'release')
    match.step()
    expect(match.g.phase).toBe('Batting')
    expect(meter.uses).toBe(1)
    action(1, 'power')
    expect(messages.at(-1)).toMatchObject({ type: 'ack', accepted: false })
  })
  it('buffers interpolation, drops older snapshots and avoids smoothing across epochs', () => {
    const frames = new Frames()
    const updates: Extract<Out, { type: 'snapshot' }>[] = []
    const match = new OnlineMatch([team(0), team(1)], defaultSettings, (seat, m) => {
      if (!seat && m.type === 'snapshot') updates.push(m)
    }, 0, 7)
    match.local.choose(0, 'bat')
    match.resync(0)
    const s = updates[0]!.state
    frames.reset(match.id)
    expect(frames.push(s, 0)).toBe(true)
    const next = { ...s, seq: s.seq + 1, tick: 6, frame: s.frame.map((n, i) => i === 0 ? n + 10 : n) }
    expect(frames.push(next, 50)).toBe(true)
    expect(frames.push(s, 60)).toBe(false)
    expect(frames.dropped).toBe(1)
    expect(frames.pose(125)?.pose[0]).toBeCloseTo(s.frame[0]! + 5)
    const reset = { ...next, seq: next.seq + 1, epoch: s.epoch + 1 }
    expect(frames.push(reset, 150)).toBe(true)
    expect(frames.pose(160)?.pose[0]).toBeCloseTo(reset.frame[0]!)
    expect(frames.push({ ...reset, match: 'new-match' }, 180)).toBe(false)
  })
})
