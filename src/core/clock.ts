export class Clock {
  static readonly frequency = 120
  tick = 0
  private previous: number | undefined
  private remainder = 0
  private readonly reasons = new Set<string>()

  get paused() { return this.reasons.size > 0 }

  suspend(reason: string) {
    this.reasons.add(reason)
    this.previous = undefined
  }

  resume(reason: string) {
    this.reasons.delete(reason)
  }

  frame(now: number, step: (tick: number) => void) {
    if (this.paused) return
    // Round absolute timestamps so fractional frame intervals telescope exactly.
    const scaled = Math.round(now * Clock.frequency * 1000)
    const elapsed = scaled - (this.previous ?? scaled)
    this.previous = scaled
    if (elapsed > 1000000 * Clock.frequency) return
    this.remainder += Math.max(0, elapsed)
    for (let i = 0; i < 16 && this.remainder >= 1000000; i++) {
      this.remainder -= 1000000
      step(++this.tick)
    }
  }
}
