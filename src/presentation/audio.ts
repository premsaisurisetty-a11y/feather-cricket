import { gain, type Channel, type Preferences } from './preferences'
export type Sound =
  | 'bat'
  | 'clean'
  | 'edge'
  | 'block'
  | 'release'
  | 'bounce'
  | 'stumps'
  | 'four'
  | 'six'
  | 'catch'
  | 'runout'
  | 'applause'
  | 'disappointment'
  | 'menu'
  | 'victory'
  | 'defeat'
  | 'trophy'
  | 'commentary'
const effects: Record<Sound, [Channel, number, number, number, OscillatorType]> = {
  bat: ['effects', 0.075, 520, 132, 'triangle'],
  clean: ['effects', 0.115, 760, 165, 'triangle'],
  edge: ['effects', 0.064, 960, 226, 'sine'],
  block: ['effects', 0.054, 235, 90, 'sine'],
  release: ['effects', 0.079, 200, 87, 'sine'],
  bounce: ['effects', 0.047, 150, 61, 'sine'],
  stumps: ['effects', 0.115, 1180, 135, 'triangle'],
  four: ['crowd', 0.55, 188, 230, 'triangle'],
  six: ['crowd', 0.82, 255, 390, 'triangle'],
  catch: ['effects', 0.1, 255, 100, 'sine'],
  runout: ['effects', 0.19, 660, 155, 'triangle'],
  applause: ['crowd', 0.47, 215, 260, 'triangle'],
  disappointment: ['crowd', 0.45, 216, 106, 'sine'],
  menu: ['effects', 0.08, 480, 320, 'sine'],
  victory: ['crowd', 0.87, 350, 525, 'triangle'],
  defeat: ['crowd', 0.49, 210, 102, 'sine'],
  trophy: ['crowd', 0.79, 470, 610, 'triangle'],
  commentary: ['commentary', 0.075, 410, 350, 'sine']
}

export class AudioMixer {
  private context?: AudioContext
  private music?: HTMLAudioElement
  private unlocked = false
  private menu = true
  private hidden = false
  private voices = 0
  private air?: AudioBuffer
  private readonly channels: Partial<Record<Channel, GainNode>> = {}
  scheduleMs = 0
  constructor(private settings: () => Preferences) {}
  async unlock(event: Pick<Event, 'isTrusted'>) {
    if (!event.isTrusted || typeof AudioContext === 'undefined') return
    try {
      this.context ??= new AudioContext()
      if (this.context.state !== 'running') await this.context.resume()
      this.unlocked = this.context.state === 'running'
      this.sync()
    } catch {
      this.unlocked = false
    }
  }
  visibility(hidden: boolean) {
    this.hidden = hidden
    if (hidden) void this.context?.suspend().catch(() => {})
    else if (this.unlocked) void this.context?.resume().catch(() => {})
    this.sync()
  }
  menuMusic(menu: boolean) {
    this.menu = menu
    this.sync()
  }
  sync() {
    const settings = this.settings()
    for (const [channel, bus] of Object.entries(this.channels))
      bus.gain.value = gain(settings, channel as Channel)
    const volume = gain(this.settings(), 'music')
    if (!this.unlocked || this.hidden || !this.menu || !volume) {
      this.music?.pause()
      return
    }
    if (!this.music) {
      this.music = new Audio(import.meta.env.BASE_URL + 'audio/pavilion.mp3')
      this.music.loop = true
    }
    this.music.volume = volume * 0.6
    if (this.music.paused) void this.music.play().catch(() => {})
  }
  private noise(ctx: AudioContext) {
    if (this.air) return this.air
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.88), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    // A bounded original noise bed. Its envelope and filter are applied per event.
    let state = 619
    for (let i = 0; i < data.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      data[i] = state / 2147483648 - 1
    }
    return this.air = buffer
  }
  play(cue: Sound) {
    const ctx = this.context
    const [channel, seconds, start, end, type] = effects[cue]
    const volume = gain(this.settings(), channel)
    if (!this.unlocked || this.hidden || !ctx || ctx.state !== 'running' || !volume || this.voices >= 8) return
    const began = performance.now()
    const time = ctx.currentTime
    const level = ctx.createGain()
    const texture = channel === 'crowd' || cue === 'bat' || cue === 'clean' || cue === 'release' || cue === 'stumps'
    let voice: AudioScheduledSourceNode
    let filter: BiquadFilterNode | undefined
    if (texture) {
      const buffer = ctx.createBufferSource()
      buffer.buffer = this.noise(ctx)
      filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = cue === 'clean' ? 0.64 : 0.93
      const lift = channel === 'crowd' ? 3.2 : cue === 'release' ? 5 : 2.7
      filter.frequency.setValueAtTime(start * lift, time)
      filter.frequency.exponentialRampToValueAtTime(end * lift, time + seconds)
      buffer.connect(filter).connect(level)
      voice = buffer
    } else {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.setValueAtTime(start, time)
      osc.frequency.exponentialRampToValueAtTime(end, time + seconds)
      osc.connect(level)
      voice = osc
    }
    level.gain.setValueAtTime(0, time)
    level.gain.linearRampToValueAtTime(channel === 'crowd' ? 0.16 : 0.21, time + (channel === 'crowd' ? 0.045 : 0.004))
    level.gain.exponentialRampToValueAtTime(0.0001, time + seconds)
    let bus = this.channels[channel]
    if (!bus) {
      bus = this.channels[channel] = ctx.createGain()
      bus.gain.value = volume
      bus.connect(ctx.destination)
    }
    level.connect(bus)
    this.voices++
    voice.onended = () => {
      this.voices--
      voice.disconnect()
      filter?.disconnect()
      level.disconnect()
    }
    voice.start(time)
    voice.stop(time + seconds)
    this.scheduleMs = performance.now() - began
  }
}

export function contactSound(impact: string, delta: number): Sound {
  return impact === 'Edge' ? 'edge' : impact === 'Block' ? 'block' :
    Math.abs(delta) <= 2 ? 'clean' : 'bat'
}
