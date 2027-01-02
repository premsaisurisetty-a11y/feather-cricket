export const tickHz = 120
export const releaseTick = 102
export const contactTick = 240
export const idealInputTick = contactTick - 18

export type Intent = 'straight' | 'off-side' | 'leg-side' | 'loft' | 'defend'

export function swipeIntent(dx: number, dy: number, threshold: number): Intent | undefined {
  if (Math.hypot(dx, dy) < threshold) return
  if (Math.abs(dy) > Math.abs(dx) * 1.25) return dy < 0 ? 'loft' : 'defend'
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'off-side' : 'leg-side'
  return 'straight'
}

export class DeliveryStudy {
  tick = 0
  swing?: { intent: Intent; tick: number }
  outcome: 'Waiting' | 'Perfect' | 'Good' | 'Contact' | 'Miss' = 'Waiting'
  contact = false

  commit(intent: Intent) {
    if (this.swing || this.tick < releaseTick || this.tick >= contactTick) return false
    this.swing = { intent, tick: this.tick }
    return true
  }

  step() {
    this.tick++
    if (this.tick !== contactTick) return
    const offset = Math.abs((this.swing?.tick ?? -120) - idealInputTick)
    this.contact = offset <= 15
    this.outcome = offset <= 3 ? 'Perfect' : offset <= 8 ? 'Good' : this.contact ? 'Contact' : 'Miss'
  }
}
