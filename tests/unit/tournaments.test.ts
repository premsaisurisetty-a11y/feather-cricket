import { describe, expect, it } from 'vitest'
import { advance as moveBall } from '../../src/core/ball'
import { deliveries } from '../../src/core/delivery'
import { MatchManager } from '../../src/core/rules/match'
import { preset } from '../../src/core/rules/competition'
import type { Context, DeliveryFacts, Event } from '../../src/core/rules/facts'
import { clubs } from '../../src/core/teams/clubs'
import { fixtureMatch, tournamentPreset, type TournamentKind } from '../../src/core/tournaments/config'
import { challenges, ChallengeScores, sixChallenge, type ChallengeSettings } from '../../src/core/tournaments/challenge'
import { fixtureRecord, simulateFixture, TournamentManager } from '../../src/core/tournaments/manager'
import { netRunRate, standings, summarize, type FixtureSummary } from '../../src/core/tournaments/stats'

const create = (kind: TournamentKind = 'league', seed = 51) =>
  new TournamentManager({ ...tournamentPreset(kind), format: 'Super Over' }, seed, clubs[0]!.id)

const facts = (context: Context, events: Event[] = [], wide = false): DeliveryFacts => ({
  ...context, release: { tick: 0, frontFoot: false, noBall: false, wide, outside: 0 },
  events: [...events, { kind: 'dead', tick: 12 }]
})
const ball = (match: MatchManager, bowler: string, events: Event[] = [], wide = false) =>
  match.resolve(facts(match.prepare(bowler), events, wide))

const run = [{ kind: 'bat', tick: 1 }, { kind: 'attempt', tick: 2 }, { kind: 'run', tick: 3 }] as const
const six = [{ kind: 'bat', tick: 1 }, { kind: 'boundary', tick: 2 }] as const

describe('tournament schedules and transition gates', () => {
  it('schedules every unordered league pair exactly once with stable IDs and a seeded round order', () => {
    const season = create()
    const fixtures = season.fixtures
    expect(fixtures).toHaveLength(66)
    expect(new Set(fixtures.map((f) => [f.home, f.away].sort().join('/'))).size).toBe(66)
    expect(new Set(fixtures.map((f) => f.id)).size).toBe(66)
    for (const c of clubs)
      expect(fixtures.filter((f) => f.home === c.id || f.away === c.id)).toHaveLength(11)
    for (const round of new Set(fixtures.map((f) => f.round)))
      expect(new Set(fixtures.filter((f) => f.round === round).flatMap((f) => [f.home, f.away])).size).toBe(12)
    expect(create().fixtures).toEqual(fixtures)
    expect(create('league', 52).fixtures).not.toEqual(fixtures)
  })

  it('supports two legs with reversed home fixtures and rejects invalid competitions', () => {
    const rules = { ...tournamentPreset('league'), legs: 2 }
    const season = new TournamentManager(rules, 1, clubs[0]!.id)
    expect(season.fixtures).toHaveLength(132)
    expect(new Set(season.fixtures.map((f) => f.home + '/' + f.away)).size).toBe(132)
    expect(() => new TournamentManager({ ...rules, teams: Array(12).fill(clubs[0]!.id) }, 1, clubs[0]!.id)).toThrow()
    expect(() => new TournamentManager({ ...rules, qualify: 3 }, 1, clubs[0]!.id)).toThrow()
  })

  it('rejects out-of-order, overlapping, incomplete, mismatched and duplicate results', () => {
    const season = create()
    const next = season.next!
    expect(() => season.beginSimulation(season.fixtures[1]!.id, true)).toThrow(/next scheduled/)
    expect(() => season.activate('bogus')).toThrow(/next scheduled/)
    const fixture = season.beginSimulation(next.id, true)
    expect(() => season.beginSimulation(next.id, true)).toThrow(/already active/)
    const record = simulateFixture(season.rules, fixture)
    expect(() => season.commitSimulation({ ...record, id: 'bogus' })).toThrow(/outside/)
    expect(() => season.commitSimulation({ ...record, innings: [] })).toThrow(/Incomplete/)
    const completed = season.commitSimulation(record)
    expect(completed.id).toBe(next.id + '/result')
    expect(() => season.commitSimulation(record)).toThrow(/outside/)
    expect(season.export().records).toHaveLength(1)
    expect(season.tables[0]!.reduce((n, row) => n + row.played, 0)).toBe(2)
  })

  it('accepts only the active human match and releases a cancelled attempt without scoring', () => {
    const first = create().next!
    const season = new TournamentManager(tournamentPreset('league'), 51, first.home)
    const game = season.activate(season.next!.id)
    expect(() => season.commit(game)).toThrow(/unfinished/)
    expect(() => season.commit(fixtureMatch(season.rules, season.next!, first.home))).toThrow(/outside/)
    expect(() => season.beginSimulation(season.next!.id)).toThrow(/already active/)
    season.cancel(first.id)
    expect(season.export().records).toEqual([])
    expect(() => season.beginSimulation(first.id)).toThrow(/delegate/)
    expect(season.activate(first.id).phase).toBe('Toss')
  })

  it('records group abandonment without innings and restores no-result points', () => {
    const next = create().next!
    const season = new TournamentManager(tournamentPreset('league'), 51, next.home)
    const game = season.activate(next.id)
    game.match.abandon()
    expect(season.commit(game)).toMatchObject({ kind: 'abandoned', winner: null })
    const rows = season.tables[0]!.slice(0, 2)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([next.home, next.away]))
    for (const row of rows) expect(row).toMatchObject({ played: 1, abandoned: 1, points: 1, nrr: 0 })
    expect(season.stats).toEqual([])
    expect(TournamentManager.restore(season.export()).tables).toEqual(season.tables)
  })

  it('rejects a tied or abandoned knockout without burning its slot', () => {
    const sample = tournamentPreset('league')
    const teams = sample.teams.slice(0, 4)
    const season = new TournamentManager({ ...sample, teams, qualify: 2, format: 'Super Over' }, 51, teams[0]!)
    while (season.next?.stage === 'group') {
      const fixture = season.beginSimulation(season.next.id, true)
      season.commitSimulation(simulateFixture(season.rules, fixture))
    }
    const next = season.next!
    season.beginSimulation(next.id, true)
    expect(() => season.commitSimulation({ id: next.id, abandoned: true, toss: null, innings: [] }))
      .toThrow(/terminal/)
    expect(season.champion).toBeNull()
    season.cancel(next.id)
    expect(season.next).toEqual(next)
  })

  it('replays fixture physics and restores validated state without mutating result copies', () => {
    const season = create('cup')
    const first = season.beginSimulation(season.next!.id, true)
    const record = simulateFixture(season.rules, first)
    expect(simulateFixture(season.rules, first)).toEqual(record)
    season.commitSimulation(record)
    const pending = season.beginSimulation(season.next!.id, true)
    const serialized = JSON.stringify(season.export())
    const restored = TournamentManager.restore(JSON.parse(serialized))
    expect(restored.next).toEqual(pending)
    expect(restored.active).toBeNull()
    expect(restored.tables).toEqual(season.tables)
    expect(restored.stats).toEqual(season.stats)
    const summary = restored.summary(first.id)!
    summary.result.winner = 'invalid'
    expect(restored.summary(first.id)!.result.winner).not.toBe('invalid')
    const tampered = JSON.parse(serialized)
    tampered.records.push(tampered.records[0])
    expect(() => TournamentManager.restore(tampered)).toThrow()
    tampered.records.pop()
    tampered.records[0].innings[0][0].deliveryId = 'unrelated'
    expect(() => TournamentManager.restore(tampered)).toThrow(/mismatched/)
    expect(() => TournamentManager.restore({ ...season.export(), version: 'v99' })).toThrow()
    expect(() => TournamentManager.restore({ ...season.export(), active: 'invalid' })).toThrow()
  })

  it.each([['league', 66, 3], ['cup', 12, 7]] as const)(
    'plays complete %s including its qualified knockout bracket',
    (kind, groupCount, knockoutCount) => {
      const season = create(kind)
      const initial = season.fixtures
      expect(initial).toHaveLength(groupCount)
      if (kind === 'cup') {
        expect(season.tables.map((pool) => pool.length)).toEqual([3, 3, 3, 3])
        for (const f of initial)
          expect(season.tables[f.group!]!.map(({ id }) => id)).toEqual(expect.arrayContaining([f.home, f.away]))
      }
      let fixture = season.next
      while (fixture) {
        season.beginSimulation(fixture.id, true)
        season.commitSimulation(simulateFixture(season.rules, fixture))
        fixture = season.next
      }
      const knockouts = season.fixtures.filter((f) => f.stage === 'knockout')
      const qualifiers = new Set(season.tables.flatMap((t) => t.slice(0, season.rules.qualify).map((r) => r.id)))
      const firstRound = knockouts.filter((f) => f.round === 1).flatMap((f) => [f.home, f.away])
      expect(new Set(firstRound)).toEqual(qualifiers)
      expect(new Set(firstRound).size).toBe(firstRound.length)
      expect(knockouts).toHaveLength(knockoutCount)
      expect(knockouts.at(-1)?.result?.winner).toBe(season.champion)
      expect(season.champion).toBeTruthy()
      expect(season.active).toBeNull()
      expect(() => season.beginSimulation(initial[0]!.id, true)).toThrow()
      expect(TournamentManager.restore(JSON.parse(JSON.stringify(season.export()))).champion).toBe(season.champion)
      expect(create(kind).fixtures).toEqual(initial)
    }, 45000
  )
})

describe('tournament scoring', () => {
  const policy = tournamentPreset('league').points

  it('uses the full quota when all out, actual balls for a chase and excludes tie-breaks and abandons', () => {
    const win: FixtureSummary = {
      teams: ['a', 'b'],
      result: { id: '1', winner: 'b', kind: 'wickets', margin: 3, round: 0 },
      regulation: [
        { team: 'a', runs: 60, balls: 48, quota: 60, allOut: true },
        { team: 'b', runs: 61, balls: 54, quota: 60, allOut: false }
      ],
      tiebreaks: [], players: []
    }
    const reducedTie: FixtureSummary = {
      ...win, result: { id: '2', winner: null, kind: 'tie', margin: 0, round: 1 },
      regulation: win.regulation.map((r) => ({ ...r, runs: 25, balls: 30, quota: 30 })),
      tiebreaks: [{ round: 1, innings: win.regulation.map((r) => ({ ...r, runs: 36, balls: 6 })) }]
    }
    const abandon: FixtureSummary = {
      ...win, result: { id: '3', winner: null, kind: 'abandoned', margin: 0, round: 0 }, regulation: []
    }
    expect(standings(['a', 'b'], [win], policy)[1]!.nrr).toBeCloseTo(6 - 61 / 9, 10)
    const [b, a] = standings(['a', 'b'], [win, reducedTie, abandon], { ...policy, win: 3 })
    expect(b).toMatchObject({ id: 'b', won: 1, tied: 1, abandoned: 1, played: 3, points: 5 })
    expect(a).toMatchObject({ id: 'a', lost: 1, tied: 1, points: 2, scored: 85, faced: 90, bowled: 84 })
    expect(a!.nrr).toBeCloseTo(netRunRate(85, 90, 86, 84), 10)
  })

  it('credits catches and run-outs only to adjudicated fielders and reconciles the scorecard', () => {
    const season = create()
    const fixture = season.next!
    const { match } = fixtureMatch(season.rules, fixture, fixture.home)
    const [home, away] = match.snapshot().teams
    const caught = away.order[1]!
    const directHit = away.order[3]!
    const bowler = away.bowlers[0]!
    match.toss(home.id, 'bat')
    match.confirm()
    match.startInnings()
    ball(match, bowler, [...six])
    ball(match, bowler, [{ kind: 'bat', tick: 1 }, { kind: 'catch', tick: 2, controlled: true, fair: true, fielder: caught }])
    ball(match, bowler, [{ kind: 'attempt', tick: 1 },
      { kind: 'grounded', tick: 2, end: 'striker', safe: false },
      { kind: 'break', tick: 3, end: 'striker', phase: 'firstRun', by: 'fielder', fair: true, crossed: false, fielder: directHit }])
    match.startInnings()
    ball(match, home.bowlers[0]!, [...six])
    ball(match, home.bowlers[0]!, [...run])
    const snapshot = match.snapshot()
    const summary = summarize(snapshot)
    expect(summary.players.find((p) => p.id === caught)?.catches).toBe(1)
    expect(summary.players.find((p) => p.id === directHit)?.runOuts).toBe(1)
    expect(summary.players.find((p) => p.id === bowler)).toMatchObject({ wickets: 1, bowlingBalls: 3 })
    expect(summary.players.reduce((n, p) => n + p.runs, 0)).toBe(13)
    expect(fixtureRecord(snapshot).innings).toHaveLength(2)
    const previous = season.beginSimulation(fixture.id, true)
    expect(previous.id).toBe(fixture.id)
    season.commitSimulation(fixtureRecord(snapshot))
    expect(season.stats.find((p) => p.id === bowler)).toMatchObject({ wickets: 1, economy: 12, bowlingAverage: 6 })
  })

  it.each([0, 'repeat'] as const)('uses the existing Super Over result rules with %s', (superOvers) => {
    const season = create()
    const { match: original } = fixtureMatch(season.rules, season.next!, season.next!.home)
    const [a, b] = original.snapshot().teams
    const match = new MatchManager('standalone', [a, b], preset('Super Over', { superOvers }))
    match.setup()
    match.toss(a.id, 'bat')
    match.confirm()
    const dots = (bowler: string) => {
      match.startInnings()
      for (let i = 0; i < 6; i++) ball(match, bowler)
    }
    dots(b.bowlers[0]!)
    dots(a.bowlers[0]!)
    if (superOvers === 0) expect(match.snapshot().result).toMatchObject({ kind: 'tie', round: 0 })
    else {
      expect(match.snapshot().result).toBeNull()
      dots(a.bowlers[0]!)
      dots(b.bowlers[0]!)
      expect(match.snapshot().result).toBeNull()
      dots(b.bowlers[0]!)
      match.startInnings()
      ball(match, a.bowlers[0]!, [...run])
      expect(match.snapshot().result).toMatchObject({ kind: 'wickets', winner: b.id, round: 2 })
      expect(summarize(match.snapshot()).tiebreaks).toHaveLength(2)
    }
  })
})

describe('Six Challenge', () => {
  const settings: ChallengeSettings = {
    id: 'wind', balls: 6, team: clubs[0]!.id, opponent: clubs[1]!.id,
    level: 'Normal', venue: 'feather-arena', featherPower: false
  }

  it.each(Object.keys(challenges) as ChallengeSettings['id'][])('uses the actual bowling and venue controls for %s', (id) => {
    const game = sixChallenge({ ...settings, id }, 51)
    game.toss('bowl')
    expect(game.batting).toBe(true)
    expect(game.bowl.delivery).toBe(deliveries[challenges[id].deliveries[0]])
    expect(game.card.rules.overs * 6).toBe(6)
    if (id === 'spin') expect(game.conditions?.pitch).toBe('Dry')
    if (id === 'pace') expect(game.bowl.power).toBe(0.96)
    if (id === 'precision') expect(game.formation).toBe('Aggressive')
    if (id === 'power') expect(game.formation).toBe('Boundary protection')
    if (id === 'wind') {
      expect(game.air?.speed).toBe(9)
      const ball = { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 12, spin: 0, grounded: false }
      const still = { ...ball }
      moveBall(ball, game.rope, undefined, 'standard', undefined, game.conditions, game.air)
      moveBall(still, game.rope)
      expect(ball.x).not.toBe(still.x)
    }
  })

  it('counts legal balls, honors the one-innings finish and retains only the best matching score', () => {
    const scores = new ChallengeScores()
    const play = (hits: number) => {
      const game = sixChallenge(settings, 51)
      game.toss('bat')
      expect(() => scores.record(settings, game)).toThrow(/unfinished/)
      const bowler = game.context.bowler
      game.match.resolve(facts(game.context, [], true))
      for (let i = 0; i < 6; i++) ball(game.match, bowler, i < hits ? [...six] : [])
      expect(game.match.stage).toBe('INNINGS_BREAK')
      expect(() => scores.record({ ...settings, id: 'spin' }, game)).toThrow()
      return scores.record(settings, game)
    }
    expect(play(2)).toEqual({ score: 13, balls: 6, wickets: 0, best: 13 })
    expect(play(1)).toEqual({ score: 7, balls: 6, wickets: 0, best: 13 })
    expect(scores.best({ ...settings, balls: 12 })).toBeUndefined()
  })
})
