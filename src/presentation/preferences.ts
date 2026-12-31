export interface Preferences {
  master: number
  music: number
  commentary: number
  crowd: number
  effects: number
  mute: boolean
  motion: boolean
  shake: boolean
  captions: boolean
  assisted: boolean
  quality: 'Low' | 'Standard' | 'High'
  presentation: boolean
  adaptive: boolean
}
export const preferred: Preferences = {
  master: 70,
  music: 38,
  commentary: 65,
  crowd: 50,
  effects: 65,
  mute: false,
  motion: false,
  shake: false,
  captions: true,
  assisted: true,
  quality: 'Standard',
  presentation: true,
  adaptive: false
}
export type Channel = 'music' | 'commentary' | 'crowd' | 'effects'
export const channels: readonly Channel[] = ['music', 'commentary', 'crowd', 'effects']
export const switches = ['mute', 'motion', 'shake', 'captions', 'assisted', 'presentation', 'adaptive'] as const
const levels = ['master', ...channels] as const
export function validatePreferences(value: unknown): Preferences {
  const base = { ...preferred }
  if (!value || typeof value !== 'object') return base
  const props = value as Record<string, unknown>
  for (const key of levels) {
    const v = props[key]
    if (typeof v === 'number' && Number.isFinite(v)) base[key] = Math.max(0, Math.min(100, v))
  }
  for (const key of switches) if (typeof props[key] === 'boolean') base[key] = props[key]
  if (props.quality === 'Low' || props.quality === 'Standard' || props.quality === 'High')
    base.quality = props.quality
  return base
}
export function parsePreferences(json: string | null) {
  try {
    return validatePreferences(JSON.parse(json ?? 'null'))
  } catch {
    return { ...preferred }
  }
}
export const gain = (p: Preferences, ch: Channel) => (p.mute ? 0 : (p.master * p[ch]) / 10000)
export const pixelScale = (quality: Preferences['quality']) =>
  quality === 'Low' ? 0.72 : quality === 'Standard' ? 0.9 : 1
