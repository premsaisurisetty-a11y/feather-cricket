export class BenchmarkRun {
  private readonly intervals = new Float64Array(54_000)
  private last: number | undefined
  private end: number | undefined
  private count = 0
  private renders = 0
  private elapsed = 0
  private simulation = 0
  private ticks = 0
  private rendering = 0
  private over16 = 0
  private over33 = 0
  private over50 = 0

  constructor(private readonly start: number) {}

  get running() { return this.end === undefined }

  stop(now: number) {
    this.end ??= now
    this.last = undefined
  }

  sample(now: number, active: boolean, sim: number, ticks: number, render: number) {
    if (!this.running) return
    if (now - this.start >= 15 * 60_000) {
      this.stop(now)
      return
    }
    if (active) {
      this.renders++
      this.simulation += sim
      this.ticks += ticks
      this.rendering += render
      if (this.last !== undefined && now > this.last) {
        const interval = now - this.last
        this.intervals[this.count++ % this.intervals.length] = interval
        this.elapsed += interval
        if (interval > 1000 / 60) this.over16++
        if (interval > 1000 / 30) this.over33++
        if (interval > 50) this.over50++
      }
    }
    this.last = active ? now : undefined
  }

  summary(now: number) {
    const count = Math.min(this.count, this.intervals.length)
    const sorted = this.intervals.slice(0, count).sort()
    const percentile = (q: number) => count ? sorted[Math.ceil(count * q) - 1]! : null
    const recentCount = Math.min(count, 28)
    const recentFrameMs = Array.from({ length: recentCount }, (_, i) =>
      this.intervals[(this.count - recentCount + i) % this.intervals.length]!)
    return {
      durationMs: Math.max(0, (this.end ?? now) - this.start),
      intervalSamples: this.count,
      percentileSamples: count,
      recentFrameMs,
      activeFps: this.elapsed ? 1000 * this.count / this.elapsed : null,
      frameMs: { p50: percentile(0.50), p95: percentile(0.95), p99: percentile(0.99) },
      longFrames: { over16_67Ms: this.over16, over33_33Ms: this.over33, over50Ms: this.over50 },
      simulationMsPerTick: this.ticks ? this.simulation / this.ticks : null,
      renderMsPerFrame: this.renders ? this.rendering / this.renders : null
    }
  }
}
