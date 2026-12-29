import { QuickMatch, defaults, type Options } from '../src/core/quick/game'
import { centreTick } from '../src/core/bowling'
import { Clock } from '../src/core/clock'
import { deliveries } from '../src/core/delivery'
import type { Stroke } from '../src/core/practice'

export interface Trial {
  stroke: Stroke
  spin: boolean
  policy: 'opportunity' | 'pressure' | 'none'
  bowlFirst?: boolean
}
export function powerMatch(options: Partial<Options>, trial: Trial, fps = 120) {
  const g = new QuickMatch({ ...defaults, ...options })
  g.plan.stroke = trial.stroke
  g.toss(trial.bowlFirst ? 'bowl' : 'bat')
  const clock = new Clock()
  let ticks = 0,
    frames = 0,
    runs = 0
  while (g.phase !== 'Result') {
    clock.frame((frames++ * 1000) / fps, () => {
      if (g.phase === 'Result') return
      if (++ticks > 300000) throw Error('Match stalled')
      if (!g.moving) g.next()
      if (g.phase === 'Prepare') {
        if (!g.batting)
          g.bowl.select(deliveries.findIndex((d) => (trial.spin ? !!d.spin : d.name === 'Yorker')))
        g.begin()
      }
      const meter = g.powers.get(g.options.team)!
      if (
        trial.policy !== 'none' &&
        meter.percent === 100 &&
        !meter.cooldown &&
        !meter.active &&
        (trial.policy === 'opportunity' ||
          g.situation.rate > 6 ||
          g.situation.remaining <= 6 ||
          g.card.wickets >= 1) &&
        !g.powerAction().blocked &&
        g.powerAction().player
      )
        g.activatePower()
      if (
        g.phase === 'Run-up' &&
        !g.batting &&
        g.bowl.state === 'RELEASE_WINDOW' &&
        g.bowl.age === centreTick
      )
        g.release()
      if (g.phase === 'Batting' && g.batting && g.shot!.tick === g.shot!.target) g.swing()
      const previous = g.phase
      g.step()
      if (g.phase !== previous && !g.moving) runs += g.events.filter((e) => e.kind === 'run').length
    })
  }
  return { g, ticks, runs }
}
