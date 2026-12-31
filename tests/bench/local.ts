import { LocalInputRouter, defaultProfiles } from '../../src/core/local/input'
import { LocalMatch } from '../../src/core/local/match'
import { calm } from '../../src/core/environment'
import { centreTick } from '../../src/core/bowling'

const raw = new LocalInputRouter(defaultProfiles(), () => true)
let checksum = 0
const batches = 180_000
const sample = performance.now()
for (let i = 0; i < batches; i++) {
  raw.submit(0, { type: 'stroke', value: i % 14 })
  raw.submit(1, { type: 'delivery', value: i % 12 })
  raw.flush(({ seat, tick }) => { checksum += seat + (tick % 11) })
}
const inputMs = performance.now() - sample

function match(seed: number) {
  const s = new LocalMatch({
    teams: ['challengers', 'royals'], names: ['Ari', 'Bo'], profiles: defaultProfiles(), mode: 'keyboard',
    format: 'Quick Cricket', venue: 'feather-arena', conditions: calm, seed, assisted: true, featherPower: true
  })
  const g = s.game
  s.choose(s.tossOwner, 'bat')
  let ticks = 0, routeMs = 0, simulationMs = 0
  while (g.phase !== 'Result') {
    if (++ticks > 50000) throw Error('Benchmark stalled')
    const { batting: bat, fielding: field } = s
    if (g.phase === 'Prepare') {
      s.router.submit(field, { type: 'delivery', value: 1 })
      s.router.submit(bat, { type: 'stroke', value: 0 })
      s.router.submit(field, { type: 'play' })
    } else if (g.phase === 'Run-up' && g.bowl.state === 'RELEASE_WINDOW' && g.bowl.age === centreTick) {
      s.router.submit(field, { type: 'power' })
      s.router.submit(field, { type: 'play' })
    } else if (g.phase === 'Batting' && g.shot?.tick === g.shot?.target) {
      s.router.submit(bat, { type: 'power' })
      s.router.submit(bat, { type: 'play' })
    } else if (g.phase === 'Fielding' && g.field.holder >= 0) s.router.submit(field, { type: 'throw' })
    else if (g.phase === 'Review' || g.phase === 'Break') s.router.submit(s.advanceOwner, { type: 'play' })
    const before = performance.now()
    const allowed = s.beforeTick()
    const after = performance.now()
    if (allowed) g.step()
    routeMs += after - before
    simulationMs += performance.now() - after
  }
  return { ticks, routeMs, simulationMs }
}
for (let i = 0; i < 5; i++) match(i)
const totals = { ticks: 0, routeMs: 0, simulationMs: 0 }
for (let i = 0; i < 40; i++) {
  const row = match(i + 51)
  for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += row[key]
}
console.log(JSON.stringify({
  batches, inputMs, usPerTwoPlayerBatch: 1000 * inputMs / batches, checksum, matches: 40, ...totals,
  routeUsPerTick: 1000 * totals.routeMs / totals.ticks,
  simUsPerTick: 1000 * totals.simulationMs / totals.ticks
}))
