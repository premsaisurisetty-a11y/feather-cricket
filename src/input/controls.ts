import type { Motion } from '../camera/orbit'

export class Controls {
  private readonly held = new Set<string>()
  private readonly points = new Map<number, {x: number, y: number}>()
  private pending = { horizontal: 0, vertical: 0, zoom: 0 }

  constructor(canvas: HTMLCanvasElement, signal: AbortSignal) {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Equal', 'Minus']
    window.addEventListener('keydown', event => {
      if (event.defaultPrevented) return
      if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
      if (keys.includes(event.code) && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        this.held.add(event.code)
      }
    }, {signal})
    window.addEventListener('keyup', event => this.held.delete(event.code), {signal})
    window.addEventListener('blur', () => this.reset(), {signal})
    canvas.addEventListener('wheel', event => {
      event.preventDefault()
      this.pending.zoom += Math.sign(event.deltaY) * 0.08
    }, {signal, passive: false})
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      this.points.set(e.pointerId, {x: e.clientX, y: e.clientY})
    }, {signal})
    canvas.addEventListener('pointermove', e => {
      const point = this.points.get(e.pointerId)
      if (!point) return
      const other = [...this.points.values()].find(p => p !== point)
      if (other) {
        const before = Math.hypot(point.x - other.x, point.y - other.y)
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        this.pending.zoom += Math.log(Math.max(1, before) / Math.max(1, after))
      } else {
        this.pending.horizontal -= (e.clientX - point.x) * 4 / canvas.clientWidth
        this.pending.vertical += (e.clientY - point.y) * 1.6 / canvas.clientHeight
      }
      point.x = e.clientX
      point.y = e.clientY
    }, {signal})
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      canvas.addEventListener(name, event => this.points.delete(event.pointerId), {signal})
    }
  }

  reset() {
    this.held.clear()
    this.points.clear()
    this.pending = { horizontal: 0, vertical: 0, zoom: 0 }
  }

  sample(): Motion {
    const down = (...keys: string[]) => Number(keys.some(key => this.held.has(key)))
    const { horizontal, vertical, zoom } = this.pending
    this.pending = { horizontal: 0, vertical: 0, zoom: 0 }
    return {
      horizontal: horizontal + (down('ArrowRight','KeyD') - down('ArrowLeft','KeyA')) * 0.014,
      vertical: vertical + (down('ArrowUp','KeyW') - down('ArrowDown','KeyS')) * 0.009,
      zoom: zoom + (down('Minus') - down('Equal')) * 0.009
    }
  }
}
