import { describe, expect, it } from 'vitest'
import { LocalInputRouter, defaultProfiles, type Routed } from '../../src/core/local/input'
import { LocalMatch, type LocalOptions } from '../../src/core/local/match'
import { calm } from '../../src/core/environment'
import { centreTick } from '../../src/core/bowling'
import { Clock } from '../../src/core/clock'
import { inningsTables, matchResultText } from '../../src/presentation/scorecard'
import { blankSave, migrateSave } from '../../src/persistence/saves'
import { startCareer } from '../../src/core/career/progression'
import { startingAppearance } from '../../src/core/career/profile'
import { TournamentManager } from '../../src/core/tournaments/manager'
import { tournamentPreset } from '../../src/core/tournaments/config'

const setup = (patch: Partial<LocalOptions> = {}): LocalOptions => ({
  teams: ['challengers', 'royals'], names: ['Ari', 'Bo'], profiles: defaultProfiles(),
  mode: 'keyboard', format: 'Super Over', venue: 'feather-arena', conditions: calm,
  seed: 51, featherPower: false, assisted: true, ...patch
})
function start(s: LocalMatch) {
  if (s.handoff !== undefined) s.acknowledge(s.handoff)
  expect(s.choose(s.tossOwner, s.tossOwner === 0 ? 'bat' : 'bowl')).toBe(true)
}
function play(options: LocalOptions, fps = 120, reverseOrder = false) {
  const s = new LocalMatch(options)
  const g = s.game
  const clock = new Clock()
  start(s)
  let count = 0, frame = 0, ticks = 0, pendingRun = true
  const innings = new Set()
  while (g.phase !== 'Result') {
    if (++frame > fps * 500) throw Error('Local test match stalled at ' + g.phase)
    clock.frame(frame * 1000 / fps, () => {
      if ((++ticks > 60000) || g.phase === 'Result') return
      const bat = s.batting, field = s.fielding
      innings.add(bat)
      if (s.handoff !== undefined) s.acknowledge(s.handoff)
      if (g.phase === 'Prepare') {
        count++
        const first = () => s.router.submit(bat, { type: 'stroke', value: 0 })
        const second = () => s.router.submit(field, { type: 'delivery', value: 1 })
        if (reverseOrder) { second(); first() }
        else { first(); second() }
        s.router.submit(field, { type: 'play' })
        pendingRun = true
      } else if (g.phase === 'Run-up' && g.bowl.age >= centreTick && g.bowl.state === 'RELEASE_WINDOW') {
        s.router.submit(field, { type: 'power' })
        s.router.submit(field, { type: 'play' })
      } else if (g.phase === 'Batting' && g.shot!.tick >= g.shot!.target) {
        s.router.submit(bat, { type: 'power' })
        s.router.submit(bat, { type: 'play' })
      } else if (g.phase === 'Fielding') {
        if (g.field.holder >= 0) s.router.submit(field, { type: 'throw' })
        if (pendingRun && g.shot?.impact) {
          if (s.router.submit(bat, { type: 'run' })) pendingRun = false
        }
      } else if (g.phase === 'Review' || g.phase === 'Break') s.router.submit(s.advanceOwner, { type: 'play' })
      s.step()
    })
  }
  return { s, count, innings, ticks }
}

describe('local input', () => {
  it('validates two independent profiles and rejects collisions within and across them', () => {
    const pair = defaultProfiles()
    const router = new LocalInputRouter(pair, () => true)
    expect(router.binding('Space')).toEqual([0, 'play'])
    expect(router.binding('Enter')).toEqual([1, 'play'])
    pair[1].left = pair[0].left
    expect(() => new LocalInputRouter(pair, () => true)).toThrow(/Conflicting/)
    const valid = defaultProfiles()
    valid[1].play = 'Escape'
    expect(() => new LocalInputRouter(valid, () => true)).toThrow(/supported/)
  })

  it('orders simultaneous command types at the same tick and filters duplicate input edges', () => {
    const r = new LocalInputRouter(defaultProfiles(), () => true)
    const log: Routed[] = []
    expect(r.press('Space')).toBe(true)
    expect(r.press('Space')).toBe(false)
    expect(r.press('Enter', true)).toBe(false)
    expect(r.submit(1, { type: 'delivery', value: 5 })).toBe(true)
    expect(r.press('Slash')).toBe(true)
    expect(r.press('KeyF')).toBe(true)
    expect(r.submit(0, { type: 'play' })).toBe(false)
    r.flush((command) => log.push(command))
    expect(log.map(({ seat, intent }) => [seat, intent.type])).toEqual([
      [1, 'delivery'], [0, 'power'], [1, 'power'], [0, 'play']
    ])
    expect(new Set(log.map(({ tick }) => tick))).toEqual(new Set([1]))
  })

  it('clears held keys, staged inputs and touch contacts across ownership epochs', () => {
    const r = new LocalInputRouter(defaultProfiles(), () => true)
    r.context('first')
    r.press('KeyA')
    r.touchStart(12, 1, { type: 'play' })
    expect(r.movement(0)).toEqual({ x: 1, z: 0 })
    expect(r.touchStart(12, 0, { type: 'play' })).toBe(false)
    r.context('next')
    expect(r.movement(0)).toBeUndefined()
    expect(r.touchEnd(12, true)).toBe(false)
    expect(r.press('KeyA')).toBe(false)
    r.flush(() => { throw Error('Previous input leaked') })
    r.release('KeyA')
    expect(r.press('KeyA')).toBe(true)
    r.touchStart(13, 1, { type: 'play' })
    expect(r.touchEnd(13, false)).toBe(false)
    r.blur()
    expect(r.press('KeyA')).toBe(true)
  })
})

describe('human versus human cricket', () => {
  it('gives toss, run-up, release and swing to the appropriate humans', () => {
    const s = new LocalMatch(setup())
    expect(s.choose(s.tossOwner === 0 ? 1 : 0, 'bat')).toBe(false)
    start(s)
    const { batting: bat, fielding: field } = s
    expect(s.game.card.batting).toBe(s.options.teams[0])
    expect(s.router.submit(bat, { type: 'delivery', value: 5 })).toBe(false)
    expect(s.router.submit(field, { type: 'stroke', value: 2 })).toBe(false)
    expect(s.router.submit(bat, { type: 'play' })).toBe(false)
    s.router.submit(field, { type: 'delivery', value: 1 })
    s.router.submit(bat, { type: 'stroke', value: 2 })
    s.router.submit(field, { type: 'play' })
    s.step()
    expect(s.game.phase).toBe('Run-up')
    expect(s.game.bowl.index).toBe(1)
    expect(s.game.plan.stroke).toBe('On drive')
    for (let i = 0; i < 350; i++) s.step()
    expect(s.game.phase).toBe('Run-up')
    expect(s.game.bowl.state).toBe('RELEASE_WINDOW')
    expect(s.router.submit(bat, { type: 'play' })).toBe(false)
    s.router.submit(field, { type: 'play' })
    s.step()
    expect(s.game.phase).toBe('Batting')
    for (let i = 0; i < 10; i++) s.step()
    expect(s.game.shot?.swing).toBeUndefined()
    expect(s.router.submit(field, { type: 'play' })).toBe(false)
    s.router.submit(bat, { type: 'play' })
    s.step()
    expect(s.game.shot?.swing).toBeTruthy()
  })

  it('enforces runner and fielding ownership, including selecting and directing a fielder', () => {
    const s = new LocalMatch(setup())
    start(s)
    const g = s.game
    s.router.submit(s.fielding, { type: 'play' })
    s.step()
    while (g.bowl.state !== 'RELEASE_WINDOW') s.step()
    for (let i = 0; i < 54; i++) s.step()
    s.router.submit(s.fielding, { type: 'play' })
    s.step()
    while (g.shot!.tick < g.shot!.target) s.step()
    s.router.submit(s.batting, { type: 'play' })
    s.step()
    for (let i = 0; i < 150 && g.phase === 'Batting'; i++) s.step()
    expect(g.phase).toBe('Fielding')
    const bat = s.batting, field = s.fielding
    for (const type of ['catch', 'throw', 'end', 'fielder'] as const) expect(s.router.submit(bat, { type })).toBe(false)
    expect(s.router.submit(field, { type: 'run' })).toBe(false)
    expect(s.router.submit(field, { type: 'cancel' })).toBe(false)
    expect(s.router.submit(field, { type: 'select', value: 5 })).toBe(true)
    expect(s.router.submit(field, { type: 'end' })).toBe(true)
    expect(s.router.submit(bat, { type: 'run' })).toBe(true)
    s.step()
    expect(g.field.controlled).toBe(5)
    expect(g.field.selectedEnd).toBe('striker')
    expect(g.events.some((e) => e.kind === 'attempt')).toBe(true)
  })

  it('freezes before private toss and batting handoffs and suppresses stale inputs', () => {
    const s = new LocalMatch(setup({ mode: 'pass' }))
    expect(s.choose(s.tossOwner, 'bat')).toBe(false)
    start(s)
    expect(s.handoff).toBe(s.fielding)
    s.acknowledge(s.fielding)
    expect(s.router.touchStart(20, s.fielding, { type: 'play' })).toBe(true)
    s.setPaused(true)
    expect(s.router.touchEnd(20, true)).toBe(false)
    expect(s.router.submit(s.fielding, { type: 'play' })).toBe(false)
    s.setPaused(false)
    s.router.submit(s.fielding, { type: 'play' })
    s.step()
    while (s.game.bowl.age !== centreTick || s.game.bowl.state !== 'RELEASE_WINDOW') s.step()
    s.router.submit(s.fielding, { type: 'play' })
    s.step()
    expect(s.game.phase).toBe('Batting')
    expect(s.handoff).toBe(s.batting)
    for (let i = 0; i < 30; i++) s.step()
    expect(s.game.shot?.tick).toBe(0)
    expect(s.acknowledge(s.fielding)).toBe(false)
    expect(s.acknowledge(s.batting)).toBe(true)
    s.step()
    expect(s.game.shot?.tick).toBe(1)
  })

  it('plays both innings deterministically across frame rates and command arrival orders', () => {
    const a = play(setup(), 30)
    const b = play(setup(), 144, true)
    expect(a.innings.size).toBe(2)
    expect(a.count).toBeGreaterThan(1)
    expect(a.s.game.snapshot).toEqual(b.s.game.snapshot)
    expect(a.s.game.snapshot.result).toBeTruthy()
    expect(a.s.game.snapshot.innings).toHaveLength(2)
    expect(inningsTables(a.s.game)).toContain('<h3>' + a.s.clubs[0]!.name)
    expect(matchResultText(a.s.game)).toMatch(/won by|tied/)
    expect([...a.s.game.powers.values()].every((power) => !power.enabled && !power.percent && !power.activations)).toBe(true)
  })

  it('activates both teams’ powers only through each owner and resets them on rematch', () => {
    const { s, innings } = play(setup({ featherPower: true, format: 'Quick Cricket' }))
    expect(innings.size).toBe(2)
    const [chicken, flamingo] = [...s.game.powers.values()]
    expect(chicken!.activations).toBeGreaterThan(0)
    expect(flamingo!.uses).toBeGreaterThan(0)
    s.dispose()
    expect(s.router.press('Space')).toBe(false)
    const rematch = new LocalMatch(setup({ featherPower: true }), 1)
    expect(rematch.choose(0, 'bat')).toBe(false)
    expect(rematch.choose(1, 'bowl')).toBe(false)
    expect(rematch.choose(1, 'bat')).toBe(true)
    expect(rematch.batting).toBe(1)
    expect([...rematch.game.powers.values()].every((power) => power.enabled && !power.percent && !power.cooldown)).toBe(true)
  })

  it('completes an isolated local match without changing career receipts or tournament journals', () => {
    const data = blankSave()
    data.career = startCareer('career-local', {
      name: 'Ari', appearance: startingAppearance, team: 'challengers', role: 'Opening batter',
      number: 99, bat: 'Right', style: 'Medium pace'
    })
    const league = new TournamentManager(tournamentPreset('league'), 51, 'challengers')
    data.seasons.league = league.export()
    const before = JSON.stringify(data)
    const local = play(setup({ mode: 'pass' })).s
    expect(local.game.snapshot.result).toBeTruthy()
    expect(JSON.stringify(data)).toBe(before)
    expect(migrateSave(JSON.parse(before))).toEqual(data)
  })
})
