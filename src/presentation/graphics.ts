import type { Quality } from '../core/environment'

export const graphics = {
  Low: { scale: 0.72, floor: 0.5, pixels: 1100000, dpr: 1.25, distantPose: 16, nearPose: 8, grain: 1 },
  Standard: { scale: 0.9, floor: 0.64, pixels: 2100000, dpr: 1.5, distantPose: 12, nearPose: 5, grain: 2 },
  High: { scale: 1, floor: 0.77, pixels: 2600000, dpr: 1.75, distantPose: 8, nearPose: 4, grain: 3 }
} as const satisfies Record<Quality, {
  scale: number; floor: number; pixels: number; dpr: number; distantPose: number; nearPose: number; grain: number
}>

export class AdaptiveResolution {
  private slow = 0
  private fast = 0
  private next = 0
  scale: number

  constructor(readonly quality: Quality) {
    this.scale = graphics[quality].scale
  }

  reset() {
    this.slow = this.fast = this.next = 0
  }

  sample(interval: number, now: number, budget: number) {
    if (!Number.isFinite(interval) || interval <= 0 || interval > 250) {
      this.reset()
      return false
    }
    this.slow = interval > budget * 1.13 ? this.slow + 1 : 0
    this.fast = interval <= budget * 1.04 ? this.fast + 1 : 0
    if (now < this.next) return false
    const { scale, floor } = graphics[this.quality]
    const previous = this.scale
    if (this.slow >= 18) this.scale = Math.max(floor, this.scale - 0.08)
    else if (this.fast >= 100) this.scale = Math.min(scale, this.scale + 0.04)
    if (previous === this.scale) return false
    this.next = now + 1400
    this.slow = this.fast = 0
    return true
  }
}

// Distant actors retain their tier until they cross the opposite edge of the band.
export function farPose(wasFar: boolean, distanceSquared: number) {
  return distanceSquared > (wasFar ? 24 ** 2 : 31 ** 2)
}
