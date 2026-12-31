import { stride } from '../../presentation/replay'
import type { Snapshot } from './protocol'

export class Frames {
  private frames: { state: Snapshot; time: number }[] = []
  private match = ''
  latest: Snapshot | undefined
  received = 0
  spacing = 50
  jitter = 0
  dropped = 0
  reset(match = '') {
    this.frames = []
    this.match = match
    this.latest = undefined
    this.received = 0
    this.spacing = 50
    this.jitter = 0
    this.dropped = 0
  }
  push(state: Snapshot, time: number) {
    if (state.match !== this.match || (this.latest && state.seq <= this.latest.seq)) {
      this.dropped++
      return false
    }
    if (this.latest) {
      const elapsed = time - this.received
      if (state.tick !== this.latest.tick && !state.paused && state.epoch === this.latest.epoch) {
        this.spacing += (elapsed - this.spacing) * 0.15
        this.jitter += (Math.abs(elapsed - 50) - this.jitter) * 0.15
      }
      if (state.epoch !== this.latest.epoch || state.delivery !== this.latest.delivery ||
        state.players.length !== this.latest.players.length ||
        state.players.some((player, i) => player !== this.latest?.players[i])) this.frames = []
    }
    this.latest = state
    this.received = time
    this.frames.push({ state, time })
    if (this.frames.length > 6) this.frames.shift()
    return true
  }
  pose(time: number, reduced = false, buffer?: Float32Array) {
    const state = this.latest
    if (!state?.frame.length) return
    const at = time - Math.min(160, Math.max(80, 2 * this.spacing + this.jitter))
    const after = this.frames.findIndex((frame) => frame.time > at)
    const high = this.frames[after] ?? this.frames.at(-1)!
    const low = this.frames[after - 1] ?? high
    const mix = reduced || low === high ? 0 : Math.max(0, Math.min(1, (at - low.time) / Math.max(1, high.time - low.time)))
    const pose = buffer?.length === low.state.frame.length ? buffer : new Float32Array(low.state.frame.length)
    pose.set(low.state.frame)
    const target = high.state.frame
    for (let i = 0; mix && i < stride; i++) {
      const a = pose[i]!
      const b = target[i]!
      if (i < 3) pose[i] = a + (b - a) * mix
      else {
        const k = (i - 3) % 5
        if (k < 2 || (k === 4 && pose[i - 1] === target[i - 1] && Math.abs(a - b) < 60)) pose[i] = a + (b - a) * mix
        if (k === 2) pose[i] = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * mix
      }
    }
    return { pose, state }
  }
}
