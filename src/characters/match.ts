import type { QuickMatch } from '../core/quick/game'
import { species, config, contact, type Action, type XYZ } from './rig'
export function uniform(id: string, i: number) {
  const n = Number(id.slice(2))
  return config(
    species[(n + (id[0] === 'H' ? 0 : 5) - 1) % species.length]!,
    i >= 11 ? 'Batting' : i === 1 ? 'Keeper' : 'Training',
    id[0] === 'H' ? '#135dee' : '#ed4031',
    n
  )
}
export function local(x: number, z: number, yaw: number, b: { x: number; y: number; z: number }): XYZ {
  const dx = b.x - x,
    dz = b.z - z
  return [dx * Math.cos(yaw) - dz * Math.sin(yaw), b.y, dz * Math.cos(yaw) + dx * Math.sin(yaw)]
}
export function motion(g: QuickMatch, i: number, clock: number, review: number): [Action, number] {
  const p = g.field.players[i],
    r = g.runners.pair[i - 11],
    s = g.shot
  const loop = clock % 180
  if (review > 22 && g.last) {
    const result = g.snapshot.result
    if (result?.winner)
      return [result.winner === (p ? g.card.fielding : g.card.batting) ? 'Victory' : 'Defeat', loop]
    if (g.last.wicket) return [p ? 'Wicket' : 'Disappointment', loop]
    const runs = g.card.battingCard.find((v) => v.player === r?.id)?.runs ?? 0
    if (r && runs >= 50 && runs % 50 < g.last.bat)
      return [runs >= 100 ? 'Century' : 'Half-century', loop]
    if (g.last.boundary) return [p ? 'Disappointment' : 'Boundary', loop]
    return ['Recovery', Math.min(review, 145)]
  }
  if (r) {
    if (r.dive) return ['Sliding stop', contact]
    if (r.direction) return ['Running', (clock * r.pace) / 7.7]
    if (g.runners.turning) return ['Turning', 120 - g.runners.turning * 6]
    if (i === 11 && s?.swing)
      return [s.swing.stroke, Math.max(0, contact + s.tick - (s.marker >= 0 ? s.marker : s.target + 18))]
    return [i === 11 ? 'Batting stance' : 'Idle', loop]
  }
  if (!i) {
    if (g.phase === 'Prepare') return ['Bowling stance', loop]
    if (g.phase === 'Run-up') {
      if (g.bowl.state === 'RUN_UP') return ['Bowling run-up', g.bowl.age]
      const d = g.bowl.delivery
      return [
        d.spin
          ? 'Spin delivery'
          : d.swing
            ? 'Swing delivery'
            : d.pace > 35
              ? 'Fast delivery'
              : 'Medium delivery',
        g.bowl.age
      ]
    }
    if (g.tick < 26) return [g.tick < 4 ? 'Ball release' : 'Follow-through', contact + g.tick]
  }
  const state = p!.action
  if (state === 'Catch') return [(s?.ball.y ?? 0) > 1.5 ? 'Aerial catching' : 'Catching', contact]
  if (state === 'Throw' || state === 'Relay') return ['Throwing', contact + 46 - p!.cooldown]
  if (state === 'Dive') return [p!.dx < 0 ? 'Diving left' : 'Diving right', contact]
  if (state === 'Slide') return ['Sliding stop', contact]
  if (g.field.holder === i)
    return [
      g.field.action === 'Wicket broken'
        ? i === 1
          ? 'Stumping'
          : 'Run-out attempt'
        : p!.dx
          ? 'Running collection'
          : 'Ground collection',
      contact
    ]
  if (state === 'Cover' || state === 'Chase')
    return [state === 'Cover' ? 'Jogging' : 'Sprinting', (clock * p!.speed) / 8]
  return [i === 1 ? 'Wicketkeeping' : 'Fielding ready', loop]
}

// Keep the first exact contact sample when a render spans several physics ticks.
export function cue(g: QuickMatch) {
  const s = g.shot
  if (!s) return
  const f = g.field
  const record = (kind: string, i: number, ball = s.ball as { x: number; y: number; z: number }) => ({
    kind,
    i,
    ball: { ...ball },
    tick: g.tick
  })
  if (!g.tick) return record('release', 0)
  if (s.marker === s.tick && g.tick === s.tick) return record('impact', 11, s.blade())
  if (f.holder >= 0 && !f.held) return record('collect', f.holder)
  const last = g.events.at(-1)
  if (last?.tick === g.tick * 10 + 5) {
    if (last.kind === 'catch')
      return record(
        'catch',
        f.players.findIndex((p) => p.action === 'Catch')
      )
    if (last.kind === 'throw')
      return record(
        'throw',
        f.players.findIndex((p) => p.cooldown === 46)
      )
  }
}
export type Cue = ReturnType<typeof cue>
