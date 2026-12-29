import { QuickMatch, defaults, type Options } from '../src/core/quick/game'
import { Clock } from '../src/core/clock'

// Fixed human inputs. The CPU and physics produce every outcome.
export function play(options: Partial<Options>, fps = 120) {
  const g = new QuickMatch({ ...defaults, format: 'Super Over', ...options })
  const clock = new Clock()
  g.toss('bat')
  let frames = 0,
    ticks = 0
  while (g.phase !== 'Result') {
    clock.frame((frames++ * 1000) / fps, () => {
      if (g.phase === 'Result') return
      if (++ticks > 300000) throw Error('Match stalled')
      if (!g.moving) g.next()
      if (g.phase === 'Prepare') g.begin()
      if (g.phase === 'Run-up' && !g.batting && g.bowl.state === 'RELEASE_WINDOW' && g.bowl.age === 54)
        g.release()
      if (g.phase === 'Batting' && g.batting && g.shot!.tick === g.shot!.target) g.swing()
      g.step()
    })
  }
  return { game: g, ticks }
}
