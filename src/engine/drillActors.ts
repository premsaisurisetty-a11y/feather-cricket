import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { CharacterRenderer } from '../characters/renderer'
import { local } from '../characters/match'
import { config, contact } from '../characters/rig'
import type { Practice } from '../core/practice'
import { centreTick, runTicks, type Bowling } from '../core/bowling'
import { handX } from '../core/delivery'
import { deliveryAction, ease, swingFrame } from '../presentation/motion'

export class DrillActors {
  private actor: CharacterRenderer | undefined
  private lastTick = 0
  constructor(private scene: Scene, private material: ShaderMaterial) {}

  batting(p: Practice, tick: number, hand: 1 | -1) {
    if (this.actor?.c.kit !== 'Batting') {
      this.actor?.dispose()
      this.actor = new CharacterRenderer(this.scene, this.material, config('Pigeon', 'Batting'))
    }
    const delta = Math.min(16, Math.max(0, tick - this.lastTick))
    this.lastTick = tick
    const actor = this.actor
    const usedHand = p.swing?.hand ?? hand
    const x = -0.88 * usedHand
    actor.mesh.position.set(x, 0, -8.93)
    const lock = p.marker >= 0 && p.tick - p.marker < 8
    actor.draw(p.swing?.stroke ?? 'Batting stance', p.swing ? swingFrame(p, contact) : tick % 180,
      delta, tick, undefined, lock ? local(x, -8.93, 0, p.blade(p.marker)) : undefined, usedHand, lock)
  }

  bowling(p: Bowling, tick: number) {
    if (this.actor?.c.kit !== 'Training') {
      this.actor?.dispose()
      this.actor = new CharacterRenderer(this.scene, this.material, config('Rooster', 'Training'))
      this.actor.mesh.rotation.y = Math.PI
    }
    const delta = Math.min(16, Math.max(0, tick - this.lastTick))
    this.lastTick = tick
    const actor = this.actor
    const run = p.state === 'RUN_UP' ? ease(p.age / runTicks) : 1
    const z = p.bowler.release.z + (1 - run) * 3 + 0.35
    actor.mesh.position.set(-0.34, 0, z)
    const anim = deliveryAction(p.delivery)
    const release = p.state === 'BALL_RELEASED'
    const held = !p.ball && p.state !== 'RUN_UP' && !p.aiming && p.state !== 'POWER_SELECTION'
    const rim = release ? p.ball : held ?
      { x: handX(p.delivery, p.bowler), y: p.bowler.release.y, z: p.bowler.release.z } : undefined
    if (p.aiming || p.state === 'POWER_SELECTION') actor.draw('Bowling stance', tick % 180, delta, tick)
    else if (p.state === 'RUN_UP') actor.draw('Bowling run-up', p.age, delta, tick)
    else actor.draw(anim, release ? contact : p.ball ? contact + Math.min(45, p.age * 1.5) :
      Math.min(contact - 1, p.age * contact / centreTick), delta, tick,
      rim && local(-0.34, z, Math.PI, rim), undefined, 1, release)
  }

  dispose() {
    this.actor?.dispose()
    this.actor = undefined
  }
}
