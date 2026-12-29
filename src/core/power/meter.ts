import type { DeliveryFacts } from '../rules/facts'
import type { Decision } from '../rules/adjudication'
import type { Ability } from './abilities'

export interface PowerAction {
  delivery: string
  team: string
  player: string
  tick: number
  blocked: string
}

export function chargeFor(
  facts: DeliveryFacts,
  decision: Decision,
  timing: string,
  error: number,
  stop: boolean
) {
  const live = facts.events.filter((event) => event.tick <= decision.deadTick)
  const contact = live.some((event) => event.kind === 'bat')
  const runs = live.filter((event) => event.kind === 'run').length
  const legal = decision.legal
  const caught = decision.wicket?.kind === 'caught'
  return {
    batting:
      (contact ? (timing === 'Perfect' ? 40 : timing === 'Good' ? 30 : 0) : 0) + Math.min(40, 20 * runs),
    fielding:
      (legal && error <= 0.75 ? 28 : 0) +
      (decision.wicket ? 40 : 0) +
      (caught ? 16 : legal && stop ? 18 : 0)
  }
}

export class PowerMeter {
  private rewarded = new Set<string>()
  private charge = 0
  private lastUse = ''
  private effect: (PowerAction & { used: boolean }) | undefined
  private wait = 0
  feedback = ''
  activations = 0
  invalid = 0
  uses = 0
  resolutions = 0
  cooldownBalls = 0
  get percent() {
    return this.charge
  }
  get cooldown() {
    return this.wait
  }
  get active() {
    return this.effect
  }
  constructor(
    readonly ability: Ability,
    readonly enabled: boolean
  ) {}

  reason(action?: PowerAction) {
    if (!this.enabled) return 'Classic mode'
    if (action && action.team !== this.ability.team) return 'Ineligible player'
    if (this.effect) return 'Already active'
    if (this.wait) return `Cooldown · ${this.wait} deliveries`
    if (this.charge < this.ability.cost) return 'Needs full charge'
    if (!action?.delivery || this.rewarded.has(action.delivery) || action.delivery === this.lastUse)
      return 'Wait for the next delivery'
    return action.blocked || (!action.player ? 'Ineligible player' : '')
  }
  activate(action: PowerAction) {
    const reason = this.reason(action)
    if (reason) {
      if (this.enabled) this.invalid++
      return reason
    }
    this.lastUse = action.delivery
    this.charge -= this.ability.cost
    this.effect = { ...action, used: false }
    this.activations++
    this.feedback = this.ability.activation
    return ''
  }
  modifier(delivery: string, tick: number) {
    const active = this.effect
    if (!active || active.delivery !== delivery) return
    if (this.ability.ticks && tick - active.tick >= this.ability.ticks) {
      this.expire()
      return
    }
    return this.ability.modifier
  }
  applied() {
    if (this.effect && !this.effect.used) {
      this.effect.used = true
      this.uses++
      this.feedback = this.ability.name + ' applied'
    }
  }
  private expire() {
    this.feedback = this.effect?.used ? this.ability.name + ' applied · cooldown' : this.ability.expiry
    this.effect = undefined
    this.wait = this.ability.cooldown
    this.resolutions++
  }
  resolve(delivery: string, reward: number) {
    if (!this.enabled || this.rewarded.has(delivery)) return
    this.rewarded.add(delivery)
    if (this.effect?.delivery === delivery) this.expire()
    else if (delivery !== this.lastUse && this.wait) {
      this.wait--
      this.cooldownBalls++
      if (!this.wait) this.feedback = 'Cooldown complete'
    }
    const previous = this.charge
    this.charge = Math.min(
      100,
      this.charge + (Number.isFinite(reward) ? Math.max(0, Math.floor(reward)) : 0)
    )
    if (previous < 100 && this.charge === 100 && !this.wait) this.feedback = 'Feather Power charged'
  }
}
