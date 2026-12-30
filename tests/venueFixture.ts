import { QuickMatch, defaults, type Options } from '../src/core/quick/game'
import { Clock } from '../src/core/clock'
import { centreTick } from '../src/core/bowling'
import type { Venue } from '../src/core/venues'

export function playVenue(venue: Venue, options: Partial<Options> = {}, fps = 120) {
  const game = new QuickMatch(
    {
      ...defaults,
      format: 'Super Over',
      environment: { ...venue.conditions, seed: options.seed ?? 51 },
      ...options
    },
    venue.boundary
  )
  const frame = new Clock()
  game.toss('bat')
  let frames = 0,
    ticks = 0
  while (game.phase !== 'Result')
    frame.frame((frames++ * 1000) / fps, () => {
      if (game.phase === 'Result') return
      if (++ticks > 300000) throw Error('Venue fixture stalled')
      if (!game.moving) game.next()
      if (game.phase === 'Prepare') game.begin()
      if (
        game.phase === 'Run-up' &&
        !game.batting &&
        game.bowl.state === 'RELEASE_WINDOW' &&
        game.bowl.age === centreTick
      )
        game.release()
      if (game.phase === 'Batting' && game.batting && game.shot!.tick === game.shot!.target) game.swing()
      game.step()
    })
  return { game, ticks }
}
