import { expect, it } from 'vitest'
import { species, config } from '../../src/characters/rig'
import { model } from '../../src/characters/model'
import { QuickMatch, defaults } from '../../src/core/quick/game'
import { scripts } from '../../src/core/ball'
import { Practice, type Stroke } from '../../src/core/practice'
import { Bowling, centreTick, runTicks } from '../../src/core/bowling'
import { eligible } from '../../src/core/rules/innings'
import type { Event } from '../../src/core/rules/facts'
import type { Format } from '../../src/core/rules/competition'
import { club, clubs } from '../../src/core/teams/clubs'
import { batting } from '../../src/core/teams/players'
import { lineup, roster } from '../../src/core/teams/lineup'
import { achievements, ProgressionManager, startCareer, validateCareer, type CareerProfile } from '../../src/core/career/progression'
import { createEntry, dress, entryLineup, fits, startingAppearance, type Creator } from '../../src/core/career/profile'
import { simulateFixture, TournamentManager } from '../../src/core/tournaments/manager'
import { ChallengeScores, sixChallenge, type ChallengeSettings } from '../../src/core/tournaments/challenge'
import { tournamentPreset } from '../../src/core/tournaments/config'
import { fieldSuccess, type TrainingId } from '../../src/core/career/training'
import { blankSave, FutureSave, migrateSave, SaveConflict, SaveManager, type SaveStore } from '../../src/persistence/saves'

const input: Creator = {
  team: clubs[0]!.id, name: 'Ari Quill', appearance: { ...startingAppearance }, number: 99,
  bat: 'Left', style: 'Off-spin', role: 'Opening batter'
}
const six: Event[] = [{ kind: 'bat', tick: 1 }, { kind: 'boundary', tick: 2 }]

function practice(stroke: Stroke = 'Straight drive', delta = 0) {
  const ball = new Practice(scripts[0]!)
  while (!ball.result) {
    if (ball.tick === ball.target + delta) ball.play({ stroke, aim: 0, hand: 1, power: 1 })
    ball.step()
  }
  return ball
}
function bowling(index = 4, delta = 0) {
  const bowl = new Bowling()
  bowl.start()
  bowl.select(index)
  bowl.confirm()
  bowl.confirm()
  bowl.setPower(75)
  bowl.confirm()
  for (let i = 0; i < runTicks + centreTick + delta; i++) bowl.step()
  bowl.confirm()
  for (let i = 0; i < 480; i++) bowl.step()
  return bowl
}
function game(p: CareerProfile, id: string, format: Format = 'Super Over', team = p.entry.player.team) {
  return new QuickMatch({
    ...defaults, team, format, matchId: id, career: structuredClone(p.entry),
    careerLook: dress(p.appearance, p.equipped)
  })
}
function cricket(match: QuickMatch, first: string, events: (ball: number, round: number, striker: string) => Event[],
  bowler?: string, spin = false) {
  const rules = match.match
  rules.toss(first, 'bat')
  rules.confirm()
  while (rules.stage !== 'RESULTS') {
    rules.startInnings()
    let guard = 0
    while (rules.stage === 'DELIVERY_PREPARATION') {
      if (++guard > 121) throw Error('Test innings stalled')
      const card = rules.snapshot().innings.at(-1)!
      const choice = bowler && eligible(card, bowler) ? bowler : card.bowlingCard.find((b) => eligible(card, b.player))!.player
      const context = rules.prepare(choice)
      rules.resolve({ ...context, release: { tick: 0, frontFoot: false, noBall: false, wide: false, outside: 0, spin },
        events: [...events(card.balls, Number(card.batting !== first), card.striker), { kind: 'dead', tick: 16 }] })
    }
  }
  return rules.snapshot()
}
function winner(p: CareerProfile, match: QuickMatch) {
  return cricket(match, p.entry.player.team, (_n, r) => r ? [] : six)
}
function tournament(p: CareerProfile, kind: 'league' | 'cup', seed: number) {
  const season = new TournamentManager({
    ...tournamentPreset(kind), teams: clubs.slice(0, 4).map((c) => c.id),
    groups: kind === 'league' ? 1 : 2, qualify: kind === 'league' ? 2 : 1, format: 'Super Over'
  }, seed, p.entry.player.team)
  const career = new ProgressionManager(p, () => 51)
  while (season.next) {
    const f = season.next
    if ([f.home, f.away].includes(p.entry.player.team)) {
      const live = season.activate(f.id, structuredClone(p.entry))
      winner(p, live)
      season.commit(live)
      career.match(live, kind)
    } else {
      season.beginSimulation(f.id)
      season.commitSimulation(simulateFixture(season.rules, f))
    }
  }
  expect(season.champion).toBe(p.entry.player.team)
  expect(career.title(season)).toBeTruthy()
  expect(career.title(season)).toBeNull()
  return season
}

it.each(species)('creates a playable %s with renderable geometry and authoritative roster references', (name) => {
  const p = startCareer('career-test', { ...input, appearance: { ...input.appearance, species: name } })
  const g = game(p, 'scoped-career')
  expect(g.profile('career-test').species).toBe(name)
  expect(g.snapshot.teams[0].order).toContain(p.entry.player.id)
  expect(g.snapshot.teams[0].order).not.toContain(p.entry.replaces)
  expect(club(p.entry.player.team).xi).toContain(p.entry.replaces)
  expect(model({ ...config(name), ...dress(p.appearance, {}) }).positions.length).toBeGreaterThan(100)
  expect(g.options.career?.player.bat).toBe('Left')
})

it('validates appearance, kit compatibility, starting numbers, keepers and bowling slots', () => {
  expect(() => createEntry('career-test', { ...input, name: '<test>' })).toThrow()
  expect(() => createEntry('career-test', { ...input, appearance: { ...input.appearance, scale: 9 } })).toThrow()
  const standard = lineup(club(input.team))
  const keeper = createEntry('career-keeper', { ...input, role: 'Wicketkeeper' })
  const spinner = createEntry('career-spin', { ...input, role: 'Spin bowler' })
  expect(entryLineup(keeper).keeper).toBe(keeper.player.id)
  expect(roster(entryLineup(spinner), spinner.player).bowlers).toContain(spinner.player.id)
  expect(() => createEntry('career-test', { ...input, number: club(input.team).squad.find((p) => p.id === standard.keeper)!.number })).toThrow(/jersey/)
  expect(fits('Peacock', 'amber-shades')).toBe(false)
  expect(fits('Penguin', 'amber-shades')).toBe(true)
})

it('uses real practice and bowling traces for training, caps skill gains and deduplicates attempts', () => {
  const p = startCareer('career-train', input)
  const progress = new ProgressionManager(p, () => 1)
  const oldTiming = p.entry.player.ratings.timing
  expect(progress.train('attempt-timing', 'timing', 'Guided', practice())).toMatchObject({ success: true, xp: 16 })
  expect(p.stage).toBe(1)
  expect(p.entry.player.ratings.timing).toBe(oldTiming + 2)
  expect(progress.train('attempt-timing', 'timing', 'Guided', practice())).toBeNull()
  expect(progress.train('attempt-miss', 'timing', 'Guided', practice('Straight drive', 20))).toMatchObject({ success: false, xp: 0 })
  expect(progress.train('attempt-block', 'defence', 'Standard', practice('Defensive block'))?.success).toBe(true)
  expect(progress.train('attempt-six', 'power', 'Standard', practice('Lofted drive'))?.success).toBe(true)
  expect(progress.train('attempt-drive', 'selection', 'Standard', practice())?.success).toBe(true)
  expect(progress.train('attempt-swing', 'swing', 'Standard', bowling(2))?.success).toBe(true)
  expect(progress.train('attempt-accuracy', 'accuracy', 'Standard', bowling(0))?.success).toBe(true)
  p.entry.player.ratings.spin = 99
  expect(progress.train('attempt-spin', 'spin', 'Standard', bowling())?.success).toBe(true)
  expect(p.entry.player.ratings.spin).toBe(100)
  expect(batting(p.entry.player.ratings).strength).toBeLessThanOrEqual(1.065)
  validateCareer(p)
})

it('uses scoped custom ratings and visible cosmetic tints without changing match rules', () => {
  const p = startCareer('career-gear', input)
  const manager = new ProgressionManager(p, () => 2)
  expect(() => manager.buy('gold-shoes')).toThrow()
  manager.train('attempt-timing', 'timing', 'Guided', practice())
  manager.buy('gold-shoes')
  expect(() => manager.buy('gold-shoes')).toThrow()
  const before = game(p, 'gear-before')
  manager.equip('gold-shoes')
  const after = game(p, 'gear-after')
  expect(after.options.careerLook?.shoeTint).toBeTruthy()
  expect(before.snapshot.rules).toEqual(after.snapshot.rules)
  expect(before.profile(p.entry.player.id).ratings).toEqual(after.profile(p.entry.player.id).ratings)
  expect(after.profile(p.entry.player.id).ratings.timing).toBe(p.entry.player.ratings.timing)
  manager.equip('gold-shoes')
  expect(p.equipped.shoes).toBeUndefined()
  validateCareer(p)
})

it('derives century, six legal sixes, first win, defended total and records from a terminal scorecard', () => {
  const p = startCareer('career-century', input)
  const progress = new ProgressionManager(p, () => 3)
  const match = game(p, 'verified-century', 'Short Match')
  expect(progress.match(match, 'franchise')).toBeNull()
  const snapshot = winner(p, match)
  expect(progress.match(match, 'franchise')).toMatchObject({ kind: 'match', xp: 48 })
  expect(progress.match(match, 'franchise')).toBeNull()
  expect(p.stats.runs).toBe(snapshot.innings[0]!.battingCard.find((b) => b.player === p.entry.player.id)?.runs)
  expect(Object.keys(p.earned)).toEqual(expect.arrayContaining(['first-flight', 'feather-fury', 'golden-beak', 'nest-defender']))
  expect(Object.keys(p.records)).toEqual(['franchise/Normal/Short Match/classic'])
  const abandoned = game(p, 'abandoned')
  abandoned.match.abandon()
  expect(progress.match(abandoned, 'practice')).toBeNull()
  validateCareer(p)
})

it('counts caught wickets, spin wickets and maidens using match evidence', () => {
  const p = startCareer('career-bowler', { ...input, role: 'Spin bowler' })
  const progress = new ProgressionManager(p, () => 4)
  const id = p.entry.player.id
  for (let i = 0; i < 5; i++) {
    const g = game(p, 'catch-' + i)
    cricket(g, g.opponent, (_, r) => r ? six :
      [{ kind: 'bat', tick: 1 }, { kind: 'catch', tick: 2, controlled: true, fair: true, fielder: id }], id, true)
    progress.match(g, 'practice')
  }
  const maiden = game(p, 'maiden')
  cricket(maiden, maiden.opponent, (_, r) => r ? six : [], id)
  progress.match(maiden, 'franchise')
  expect(p.stats).toMatchObject({ catches: 10, wickets: 10, spinWickets: 10 })
  expect(Object.keys(p.earned)).toEqual(expect.arrayContaining(['sky-guardian', 'spin-master', 'perfect-over']))
  expect(Object.keys(p.records)).toHaveLength(2)
  validateCareer(p)
})

it('reaches all seven stages through completed training, matches, league and cup evidence', () => {
  const p = startCareer('career-legend', input)
  const progress = new ProgressionManager(p, () => 5)
  progress.train('attempt-one', 'timing', 'Guided', practice())
  progress.train('attempt-two', 'accuracy', 'Guided', bowling(0))
  for (let i = 0; i < 2; i++) {
    const g = game(p, 'rookie-match-' + i)
    winner(p, g)
    progress.match(g, 'franchise')
  }
  expect(p.stage).toBe(4)
  expect(p.entry.captain).toBe(true)
  const league = tournament(p, 'league', 51)
  expect(p.stage).toBe(6)
  const cup = tournament(p, 'cup', 63)
  expect(Object.keys(p.earned)).toContain('feather-champion')
  expect(Object.keys(p.earned)).toContain('world-conqueror')
  expect(Object.keys(p.earned)).toContain('bird-legend')
  expect(Object.keys(achievements)).toHaveLength(10)
  expect(Object.keys(p.ledger).filter((key) => key.startsWith('stage/'))).toHaveLength(6)
  const restored = migrateSave({ ...blankSave(), career: p, seasons: { league: league.export(), cup: cup.export() } })
  expect(TournamentManager.restore(restored.seasons.league).stats).toEqual(league.stats)
  expect(restored.career?.stage).toBe(6)
})

it('migrates the previous envelope and rejects unsupported schemas, false rewards and unknown IDs', () => {
  const p = startCareer('career-save', input)
  const old = { version: 1, revision: 2, career: p, seasons: {} }
  expect(migrateSave(old)).toMatchObject({ version: 2, challenges: [], revision: 2 })
  expect(() => migrateSave({ ...old, version: 900 })).toThrow(FutureSave)
  expect(() => migrateSave({ ...old, career: { ...p, xp: 400 } })).toThrow(/reconcile/)
  expect(() => migrateSave({ ...old, career: { ...p, inventory: ['unknown-skin'] } })).toThrow()
  expect(() => migrateSave({ ...blankSave(), challenges: [{ key: '[]', score: 1 }] })).toThrow()
})

it('commits a recoverable save, keeps session data on denial and refuses concurrent overwrites', async () => {
  let state: unknown = undefined
  let backup: unknown
  let deny = false
  const store: SaveStore = {
    async read() { return { current: state, backup } },
    async commit(next, revision) {
      if (deny) throw Error('quota')
      if ((state as { revision?: number } | undefined)?.revision !== undefined &&
        (state as { revision: number }).revision !== revision) throw new SaveConflict('Another tab changed this save')
      backup = state
      state = structuredClone(next)
    }
  }
  const a = new SaveManager(async () => store)
  await a.ready()
  a.data.career = startCareer('career-save', input)
  await a.persist()
  const b = new SaveManager(async () => store)
  await b.ready()
  expect(b.data.career?.entry.player.name).toBe(input.name)
  deny = true
  await a.persist()
  expect(a.status).toContain('session-only')
  expect(a.data.career).toBeTruthy()
  deny = false
  await a.persist()
  await b.persist()
  expect(b.status).toContain('Another tab')
  state = { ...blankSave(), revision: 2, career: { stage: -9 } }
  const recovered = new SaveManager(async () => store)
  await recovered.ready()
  expect(recovered.data.career?.entry.player.name).toBe(input.name)
  const missing = new SaveManager(async () => { throw Error('denied') })
  await missing.ready()
  expect(missing.status).toContain('session-only')
})

it.each(['catching', 'ground', 'running', 'awareness'] as const)(
  'measures %s from control inputs and the fixed-tick match instead of awarding it at entry',
  (id: TrainingId) => {
    const fielding = id !== 'running'
    let evidence: QuickMatch | undefined
    for (let seed = 1; seed <= 25 && !evidence; seed++) {
      const g = new QuickMatch({ ...defaults, seed: seed * 123, level: 'Easy', format: 'Quick Cricket',
        autoField: false, autoRun: false, trainingSide: fielding ? 'bowl' : 'bat' })
      g.toss('bat')
      expect(fieldSuccess(id, 'Guided', g)).toBe(false)
      let called = false
      for (let tick = 0; tick < 26000; tick++) {
        if (fieldSuccess(id, 'Guided', g)) { evidence = g; break }
        if (g.phase === 'Result' || (g.phase === 'Break' && id !== 'awareness')) break
        if (g.phase === 'Prepare') {
          g.plan.stroke = id === 'running' ? (['Cover drive', 'Pull shot', 'Cut shot', 'Off drive', 'Flick shot'] as const)[seed % 5]! : 'Straight drive'
          g.plan.power = id === 'running' ? 0.82 + (seed % 3) * 0.08 : 1
          g.plan.aim = id === 'running' ? -18 + (seed % 7) * 6 : 0
          g.begin()
          called = false
        } else if (!g.moving) g.next()
        if (g.phase === 'Run-up' && !g.batting && g.bowl.state === 'RELEASE_WINDOW' &&
          g.bowl.age === centreTick) g.release()
        if (g.phase === 'Batting' && g.batting && g.shot?.tick === g.shot?.target) g.swing()
        if (!g.batting && (g.phase === 'Fielding' || g.phase === 'Batting')) {
          g.field.catchTicks = id === 'catching' ? 160 : 0
          g.field.throwQueued = id === 'ground' && g.field.holder >= 0
        }
        if (g.batting && g.phase === 'Fielding' && !called && g.shot?.impact) {
          g.call()
          called = true
        }
        g.step()
      }
    }
    expect(evidence).toBeTruthy()
    const profile = startCareer('career-field-training', input)
    const result = new ProgressionManager(profile).train('attempt-' + id, id, 'Guided', evidence!)
    expect(result?.success).toBe(true)
  }
)

it('restores authoritative Six Challenge bests isolated by scenario, rules and difficulty', () => {
  const settings: ChallengeSettings = {
    id: 'pace', balls: 6, team: clubs[0]!.id, opponent: clubs[1]!.id, level: 'Easy',
    venue: 'feather-arena', featherPower: false
  }
  const game = sixChallenge(settings, 51)
  game.toss('bat')
  const bowler = game.context.bowler
  for (let i = 0; i < 6; i++) {
    const context = i ? game.match.prepare(bowler) : game.context
    game.match.resolve({ ...context, release: { tick: 0, frontFoot: false, noBall: false, wide: false, outside: 0 },
      events: [...(i === 0 ? six : []), { kind: 'dead', tick: 9 }] })
  }
  const scores = new ChallengeScores()
  scores.record(settings, game)
  const restored = migrateSave(JSON.parse(JSON.stringify({ ...blankSave(), challenges: scores.export() })))
  const next = new ChallengeScores()
  next.restore(restored.challenges)
  expect(next.best(settings)).toBe(6)
  expect(next.best({ ...settings, id: 'spin' })).toBeUndefined()
  expect(next.best({ ...settings, level: 'Normal' })).toBeUndefined()
  expect(next.best({ ...settings, featherPower: true })).toBeUndefined()
})
