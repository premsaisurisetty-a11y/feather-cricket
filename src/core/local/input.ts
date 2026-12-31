import { check } from '../rules/competition'

export const seats = [0, 1] as const
export type Seat = (typeof seats)[number]
export type Pair<T> = [T, T]
export const commands = [
  'left', 'right', 'up', 'down', 'previous', 'next', 'less', 'more', 'play',
  'run', 'cancel', 'dive', 'catch', 'throw', 'end', 'fielder', 'power', 'pause'
] as const
export type Command = (typeof commands)[number]
export type Profile = Record<Command, string>
export const commandNames: Record<Command, string> = {
  left: 'Left', right: 'Right', up: 'Up', down: 'Down', previous: 'Previous shot / delivery',
  next: 'Next shot / delivery', less: 'Less power', more: 'More power',
  play: 'Start / release / swing / advance', run: 'Call run', cancel: 'Cancel run',
  dive: 'Dive', catch: 'Catch', throw: 'Throw', end: 'Cycle throw target', fielder: 'Next fielder',
  power: 'Feather Power', pause: 'Pause'
}
const profiles = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'Space',
    'KeyR', 'KeyT', 'KeyV', 'KeyC', 'KeyB', 'KeyG', 'KeyH', 'KeyF', 'KeyP'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Minus', 'Equal', 'Enter',
    'BracketLeft', 'BracketRight', 'Backslash', 'KeyJ', 'KeyK', 'KeyL', 'KeyO', 'Slash', 'Semicolon']
] as const
export function defaultProfiles(): Pair<Profile> {
  return profiles.map((keys) => Object.fromEntries(commands.map((action, i) => [action, keys[i]]))) as Pair<Profile>
}
export const canBind = (code: string) =>
  /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Enter|Comma|Period|Minus|Equal|BracketLeft|BracketRight|Backslash|Slash|Semicolon|Quote|Backquote)$/.test(code)
export function validateProfiles(values: Pair<Profile>) {
  const used = new Set<string>()
  for (const seat of seats) for (const action of commands) {
    const code = values[seat][action]
    check(typeof code === 'string' && canBind(code), 'Choose a supported gameplay key')
    check(!used.has(code), 'Conflicting binding · ' + code)
    used.add(code)
  }
}
export type Intent = { type: Command } |
  { type: 'stroke' | 'delivery' | 'effort' | 'formation' | 'select'; value: number } |
  { type: 'target' | 'steer'; x: number; z: number }
export type Routed = { seat: Seat; intent: Intent; tick: number }
const direction = ['left', 'right', 'up', 'down'] as const
const priority: Intent['type'][] = [
  'formation', 'stroke', 'delivery', 'previous', 'next', 'target', 'effort', 'less', 'more',
  'select', 'fielder', 'steer', 'left', 'right', 'up', 'down', 'end', 'cancel', 'run',
  'catch', 'dive', 'throw', 'power', 'play', 'pause'
]
export class LocalInputRouter {
  private readonly bindings = new Map<string, [Seat, Command]>()
  private readonly pressed = new Set<string>()
  private readonly held = new Map<string, [Seat, Command]>()
  private readonly contacts = new Map<number, { seat: Seat; intent: Intent }>()
  private readonly queue = new Map<string, Routed>()
  private stamp = ''
  private at = 0
  constructor(
    readonly profiles: Pair<Profile>,
    private readonly allowed: (seat: Seat, intent: Intent) => boolean
  ) {
    validateProfiles(profiles)
    for (const seat of seats) for (const action of commands)
      this.bindings.set(profiles[seat][action], [seat, action])
  }
  context(stamp: string) {
    if (stamp === this.stamp) return
    this.stamp = stamp
    this.clear()
  }
  binding(code: string) { return this.bindings.get(code) }
  press(code: string, repeat = false) {
    const binding = this.bindings.get(code)
    if (!binding || repeat || this.pressed.has(code)) return false
    this.pressed.add(code)
    const [seat, type] = binding
    const accepted = this.submit(seat, { type })
    if (accepted && direction.some((command) => command === type)) this.held.set(code, binding)
    return accepted
  }
  release(code: string) {
    this.pressed.delete(code)
    this.held.delete(code)
  }
  submit(seat: Seat, intent: Intent) {
    if (!this.allowed(seat, intent)) return false
    const key = seat + '/' + intent.type
    if (this.queue.has(key)) {
      // Sliders and steering can replace their sample. Edge commands fire once per tick.
      if (!('value' in intent) && !('x' in intent)) return false
    }
    this.queue.set(key, { seat, intent: { ...intent }, tick: this.at + 1 })
    return true
  }
  touchStart(pointer: number, seat: Seat, intent: Intent) {
    if (this.contacts.has(pointer) || !this.allowed(seat, intent)) return false
    this.contacts.set(pointer, { seat, intent: { ...intent } })
    return true
  }
  touchEnd(pointer: number, commit: boolean) {
    const contact = this.contacts.get(pointer)
    this.contacts.delete(pointer)
    return !!contact && commit && this.submit(contact.seat, contact.intent)
  }
  movement(seat: Seat) {
    let x = 0, z = 0
    for (const [owner, move] of this.held.values()) {
      if (owner !== seat) continue
      x += Number(move === 'left') - Number(move === 'right')
      z += Number(move === 'down') - Number(move === 'up')
    }
    return x || z ? { x, z } : undefined
  }
  flush(apply: (entry: Routed) => void) {
    this.at++
    if (!this.queue.size) return
    // The fixed tick owns dispatch. Configuration and defensive decisions precede the play edge.
    const batch = [...this.queue.values()].sort((a, b) =>
      priority.indexOf(a.intent.type) - priority.indexOf(b.intent.type) || a.seat - b.seat)
    this.queue.clear()
    for (const entry of batch)
      if (this.allowed(entry.seat, entry.intent)) apply(entry)
  }
  blur() {
    this.clear()
    this.pressed.clear()
  }
  clear() {
    this.queue.clear()
    this.contacts.clear()
    this.held.clear()
  }
}
