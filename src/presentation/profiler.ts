export class FrameProfiler {
  private readonly intervals = new Float64Array(120)
  private samples = 0
  private previous: number | undefined
  simulation = 0
  render = 0

  record(now: number, simulation: number, render: number, active = true) {
    if (active && this.previous !== undefined) {
      const elapsed = now - this.previous
      if (elapsed > 0) {
        this.intervals[this.samples++ % this.intervals.length] = elapsed
      }
    }
    this.previous = active ? now : undefined
    this.simulation = simulation
    this.render = render
  }

  summary() {
    const intervals = Array.from(this.intervals.subarray(0, Math.min(this.samples, this.intervals.length)))
    if (!intervals.length) return { fps: '—', times: '—', graph: '—' }
    const sorted = intervals.slice().sort((a, b) => a - b)
    const bins = '▁▂▃▄▅▆▇█'
    const last = Math.min(this.samples, 28)
    let graph = ''
    for (let i = this.samples - last; i < this.samples; i++) {
      const value = this.intervals[i % this.intervals.length]!
      graph += bins[Math.min(7, Math.floor(value / 12))]!
    }
    return {
      fps: (1000 * intervals.length / intervals.reduce((sum, t) => sum + t, 0)).toFixed(1),
      times: [0.5, 0.95, 0.99].map(p => sorted[Math.ceil(sorted.length * p) - 1]!.toFixed(1)).join(' / '),
      graph
    }
  }
}

type TimerExtension = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export class GpuTimer {
  private readonly extension: TimerExtension | null
  private query: WebGLQuery | null = null
  private completed = false
  ms: number | undefined

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.extension = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension | null
  }

  begin() {
    const { gl, extension } = this
    if (!extension) return
    if (this.query && this.completed) {
      if (!gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) return
      if (!gl.getParameter(extension.GPU_DISJOINT_EXT))
        this.ms = (gl.getQueryParameter(this.query, gl.QUERY_RESULT) as number) / 1e6
      gl.deleteQuery(this.query)
      this.query = null
    }
    this.query = gl.createQuery()
    this.completed = false
    if (this.query) gl.beginQuery(extension.TIME_ELAPSED_EXT, this.query)
  }

  end() {
    if (!this.query || this.completed || !this.extension) return
    this.gl.endQuery(this.extension.TIME_ELAPSED_EXT)
    this.completed = true
  }

  dispose() {
    this.end()
    if (this.query) this.gl.deleteQuery(this.query)
    this.query = null
  }
}
