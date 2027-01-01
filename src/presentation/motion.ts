import { lead, type Practice } from '../core/practice'
import type { Delivery } from '../core/delivery'
import type { Highlight } from './broadcast'

export const ease = (progress: number) => {
  const t = Math.max(0, Math.min(1, progress))
  return t * t * (3 - 2 * t)
}

export function turn(from: number, to: number, fraction: number) {
  const delta = to - from
  return from + Math.atan2(Math.sin(delta), Math.cos(delta)) * fraction
}

export const swingFrame = (shot: Practice, contact: number) => {
  if (!shot.swing) return 0
  if (shot.marker >= 0) return contact + Math.max(0, shot.tick - shot.marker)
  const windup = shot.tick - shot.target - shot.swing.delta
  return Math.max(0, contact + (windup - lead) * (windup < lead ? 2.2 : 1))
}

export const deliveryAction = (delivery: Delivery) =>
  delivery.spin ? 'Spin delivery' : delivery.swing ? 'Swing delivery' :
    delivery.pace > 35 ? 'Fast delivery' : 'Medium delivery'

export const replayAngle = (kinds: readonly Highlight[], reduced: boolean) =>
  reduced || kinds.includes('Close run-out') ? 'Wide' :
    kinds.includes('Wicket') && !kinds.includes('Diving catch') ? 'Reverse' : 'Follow'
