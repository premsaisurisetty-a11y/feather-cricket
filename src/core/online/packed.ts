import { wireVersion, type ServerMessage, type Snapshot } from './protocol'

export const packedProtocol = 'feather-packed-v1'

const fields = [
  'match', 'tick', 'seq', 'epoch', 'phase', 'delivery', 'batting', 'toss', 'advance',
  'paused', 'reversed', 'runs', 'wickets', 'overs', 'target', 'innings', 'limit', 'power',
  'players', 'velocity', 'result', 'timing', 'available', 'own', 'frame'
] as const satisfies readonly (keyof Snapshot)[]
const frameSize = 68

function packFrame(frame: Snapshot['frame']) {
  if (frame.length !== frameSize) return frame
  let bytes = ''
  for (const coordinate of frame) {
    const n = Math.round(coordinate * 1000)
    if (n < -0x800000 || n > 0x7fffff || n / 1000 !== coordinate) return frame
    bytes += String.fromCharCode(n & 255, (n >> 8) & 255, (n >> 16) & 255)
  }
  return btoa(bytes)
}

const frames = new WeakMap<Snapshot['frame'], string | Snapshot['frame']>()
export function encodeSnapshot(s: Snapshot) {
  let frame = frames.get(s.frame)
  if (!frame) {
    frame = packFrame(s.frame)
    frames.set(s.frame, frame)
  }
  return { v: wireVersion, type: 'pose' as const, data: fields.map(k => k === 'frame' ? frame : s[k]) }
}

export function decodeServer(message: ServerMessage | ReturnType<typeof encodeSnapshot>): ServerMessage | undefined {
  if (message?.v !== wireVersion) return
  if (message.type !== 'pose') return message as ServerMessage
  const { data } = message as ReturnType<typeof encodeSnapshot>
  if (!Array.isArray(data) || data.length !== fields.length) return
  const last = fields.length - 1
  let frame = data[last]
  if (typeof frame === 'string') {
    if (frame.length !== frameSize * 4 || !/^[A-Za-z0-9+/]+$/.test(frame)) return
    const bytes = atob(frame)
    if (bytes.length !== frameSize * 3) return
    const values = new Array<number>(frameSize)
    for (let i = 0; i < values.length; i++) {
      const offset = i * 3
      values[i] = ((bytes.charCodeAt(offset) | bytes.charCodeAt(offset + 1) << 8 |
        bytes.charCodeAt(offset + 2) << 16) << 8 >> 8) / 1000
    }
    frame = values
  }
  if (!Array.isArray(frame) || (frame.length !== 0 && frame.length !== frameSize)) return
  const pairs = fields.map((key, i) => [key, i === last ? frame : data[i]])
  return { v: wireVersion, type: 'snapshot', state: Object.fromEntries(pairs) as unknown as Snapshot }
}
