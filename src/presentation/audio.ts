import { gain, type Channel, type Preferences } from './preferences'
export type Sound =
  | 'bat'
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
  bat: ['effects', 0.085, 560, 102, 'triangle'],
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
  play(cue: Sound) {
    const ctx = this.context
    const [channel, seconds, start, end, type] = effects[cue]
    const volume = gain(this.settings(), channel)
    if (!this.unlocked || this.hidden || !ctx || ctx.state !== 'running' || !volume || this.voices >= 8) return
    const began = performance.now()
    const time = ctx.currentTime,
      osc = ctx.createOscillator(),
      level = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(start, time)
    osc.frequency.exponentialRampToValueAtTime(end, time + seconds)
    level.gain.setValueAtTime(0, time)
    level.gain.linearRampToValueAtTime(channel === 'crowd' ? 0.065 : 0.2, time + 0.008)
    level.gain.exponentialRampToValueAtTime(0.0001, time + seconds)
    let bus = this.channels[channel]
    if (!bus) {
      bus = this.channels[channel] = ctx.createGain()
      bus.gain.value = volume
      bus.connect(ctx.destination)
    }
    osc.connect(level).connect(bus)
    this.voices++
    osc.onended = () => {
      this.voices--
      osc.disconnect()
      level.disconnect()
    }
    osc.start(time)
    osc.stop(time + seconds)
    this.scheduleMs = performance.now() - began
  }
}
