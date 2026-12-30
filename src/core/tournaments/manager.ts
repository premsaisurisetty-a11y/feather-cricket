import type { CareerEntry } from '../career/profile'
import type { Config } from '../../characters/rig'
import type { QuickMatch } from '../quick/game'
import { Random } from '../quick/ai'
import { check, integer } from '../rules/competition'
import type { DeliveryFacts } from '../rules/facts'
import { fixtureMatch, fixtureVenue, shuffled, validateTournamentRules, type Fixture, type TournamentRules } from './config'
import { playerTable, standings, summarize, type FixtureSummary, type MatchResult, type Snapshot } from './stats'

export interface FixtureRecord {
  id: string
  toss: Snapshot['toss']
  innings: DeliveryFacts[][]
  abandoned: boolean
  career?: CareerEntry
}
export interface TournamentState {
  version: 'tournament-state-v1'
  seed: number
  rules: TournamentRules
  franchise: string
  records: FixtureRecord[]
  active: string | null
}
export function fixtureRecord(snapshot: Snapshot, career?: CareerEntry): FixtureRecord {
  check(snapshot.stage === 'RESULTS' && snapshot.result, 'Fixture is unfinished')
  return {
    id: snapshot.id,
    toss: snapshot.toss,
    innings: snapshot.innings.map((card) => card.history.map(({ facts }) => facts)),
    abandoned: snapshot.result.kind === 'abandoned',
    ...(career ? { career: structuredClone(career) } : {})
  }
}

function replay(rules: TournamentRules, fixture: Fixture, record: FixtureRecord) {
  check(record.id === fixture.id && typeof record.abandoned === 'boolean' &&
    Array.isArray(record.innings), 'Invalid fixture record')
  const { match } = fixtureMatch(rules, fixture, record.career?.player.team ?? fixture.home, true, record.career)
  if (record.toss) {
    match.toss(record.toss.winner, record.toss.choice)
    match.confirm()
    for (const deliveries of record.innings) {
      check(Array.isArray(deliveries), 'Invalid innings evidence')
      match.startInnings()
      for (const facts of deliveries) {
        match.prepare(facts.bowler)
        match.resolve(facts)
      }
    }
  } else check(record.abandoned && !record.innings.length, 'Missing toss')
  if (record.abandoned) match.abandon()
  const snapshot = match.snapshot()
  check(snapshot.stage === 'RESULTS' && snapshot.result, 'Incomplete fixture evidence')
  return snapshot
}

export function simulateFixture(rules: TournamentRules, fixture: Fixture) {
  const game = fixtureMatch(rules, fixture, fixture.home, true)
  game.toss(game.opponentChoice)
  for (let ticks = 0; game.phase !== 'Result'; ticks++) {
    check(ticks < 4_000_000, 'Fixture exceeded the simulation budget')
    if (!game.moving) game.next()
    if (game.phase === 'Prepare') game.begin()
    game.step()
  }
  return fixtureRecord(game.snapshot)
}

export class TournamentManager {
  private readonly config: TournamentRules
  private readonly random: Random
  private readonly schedule: Fixture[] = []
  private readonly completed = new Map<string, { record: FixtureRecord; summary: FixtureSummary }>()
  private readonly pools: string[][]
  private current: { fixture: Fixture; game: QuickMatch | null } | null = null
  private championId: string | null = null

  constructor(rules: TournamentRules, readonly seed: number, readonly franchise: string) {
    validateTournamentRules(rules)
    check(integer(seed, 0xffffffff) && rules.teams.includes(franchise), 'Invalid tournament identity')
    this.config = structuredClone(rules)
    this.random = new Random(seed ^ 0x43251c92)
    const entries = shuffled(rules.teams, seed)
    this.pools = Array.from({ length: rules.groups }, (_, i) =>
      entries.filter((_, index) => index % rules.groups === i))
    this.groupFixtures()
  }

  get rules() { return structuredClone(this.config) }
  get fixtures() {
    return this.schedule.map((f) => ({
      ...f, result: structuredClone(this.completed.get(f.id)?.summary.result ?? null)
    }))
  }
  get active() { return this.current?.fixture.id ?? null }
  get champion() { return this.championId }
  get next() {
    const fixture = this.schedule.find((entry) => !this.completed.has(entry.id))
    return fixture ? { ...fixture } : null
  }
  get tables() {
    return this.pools.map((pool, group) => standings(pool, this.schedule.flatMap((f) => {
      if (f.group !== group) return []
      const summary = this.completed.get(f.id)?.summary
      return summary ? [summary] : []
    }), this.config.points))
  }
  get stats() { return playerTable([...this.completed.values()].map(({ summary }) => summary)) }

  private add(home: string, away: string, group: number | null, round: number, slot: number) {
    const stage = group === null ? 'knockout' : 'group'
    const id = `${this.config.kind}-${this.seed}/${stage}/${group === null ? '' : group + 1 + '/'}${round}/${slot}`
    check(home !== away && !this.schedule.some((f) => f.id === id), 'Duplicate fixture')
    const seed = Math.floor(this.random.next() * 0x100000000)
    this.schedule.push({ id, home, away, group, round, stage, seed,
      venue: fixtureVenue(this.config, home, seed).id })
  }

  private groupFixtures() {
    // The circle rotates around the first team. A bye fills an odd-sized group.
    const size = this.pools[0]!.length
    const slots = size + size % 2
    const rotating = this.pools.map((pool) => [...pool, ...(size % 2 ? [null] : [])])
    for (let leg = 0; leg < this.config.legs; leg++) {
      for (let round = 0; round < slots - 1; round++) {
        for (const [g, items] of rotating.entries()) {
          for (let i = 0; i < slots / 2; i++) {
            const a = items[i], b = items[slots - 1 - i]
            if (!a || !b) continue
            const flip = (round + i + leg) % 2
            this.add(flip ? b : a, flip ? a : b, g, leg * (slots - 1) + round + 1, i + 1)
          }
          items.splice(1, 0, items.pop()!)
        }
      }
    }
  }

  private knockout(entries: string[], round: number) {
    check(new Set(entries).size === entries.length && [2, 4, 8].includes(entries.length),
      'Invalid knockout bracket')
    for (let i = 0; i < entries.length; i += 2)
      this.add(entries[i]!, entries[i + 1]!, null, round, i / 2 + 1)
  }
  private progress(fixture: Fixture) {
    if (this.next) return
    if (fixture.stage === 'group') {
      const qualified = this.tables.map((table) => table.slice(0, this.config.qualify).map(({ id }) => id))
      const count = this.config.groups * this.config.qualify
      // Seed the top-ranked teams across both halves of the bracket.
      const bracket = count === 8 ? [0, 7, 3, 4, 1, 6, 2, 5] : count === 4 ? [0, 3, 1, 2] : [0, 1]
      const ranked = Array.from({ length: this.config.qualify }, (_, rank) =>
        qualified.map((pool) => pool[rank]!)).flat()
      this.knockout(bracket.map((i) => ranked[i]!), 1)
      return
    }
    const winners = this.schedule.filter((f) => f.stage === 'knockout' && f.round === fixture.round)
      .map((f) => this.completed.get(f.id)?.summary.result.winner)
    check(winners.every((id): id is string => id != null), 'Knockout round lacks a winner')
    if (winners.length === 1) this.championId = winners[0]!
    else this.knockout(winners, fixture.round + 1)
  }

  private requireNext(id: string) {
    const fixture = this.next
    check(fixture?.id === id && !this.champion, 'Only the next scheduled fixture can be activated')
    return fixture
  }
  activate(id: string, career?: CareerEntry, look?: Partial<Config>) {
    check(!this.current, 'A fixture is already active')
    const fixture = this.requireNext(id)
    const game = fixtureMatch(this.config, fixture, this.franchise, false, career, look)
    this.current = { fixture, game }
    return game
  }
  cancel(id: string) {
    check(this.current?.fixture.id === id, 'Fixture is not active')
    this.current = null
  }
  commit(game: QuickMatch): MatchResult {
    check(this.current && this.current.game === game, 'Result is outside the active fixture')
    const snapshot = game.match.snapshot()
    return this.finish(this.current.fixture, fixtureRecord(snapshot, game.options.career), snapshot)
  }
  beginSimulation(id: string, delegated = false) {
    check(!this.current, 'A fixture is already active')
    const fixture = this.requireNext(id)
    check(delegated || ![fixture.home, fixture.away].includes(this.franchise), 'Play your franchise fixture or delegate it')
    this.current = { fixture, game: null }
    return fixture
  }
  commitSimulation(record: FixtureRecord) {
    check(this.current && !this.current.game && this.current.fixture.id === record.id,
      'Simulation is outside the active fixture')
    const fixture = this.current.fixture
    check(!record.career, 'AI fixtures cannot register a career player')
    return this.finish(fixture, record, replay(this.config, fixture, record))
  }
  private finish(fixture: Fixture, record: FixtureRecord, snapshot: Snapshot) {
    const result = snapshot.result
    check(result?.id === fixture.id + '/result' && snapshot.stage === 'RESULTS' &&
      (result.winner === null || result.winner === fixture.home || result.winner === fixture.away) &&
      (fixture.stage === 'group' || result.winner !== null), 'Invalid terminal fixture result')
    check(!this.completed.has(fixture.id), 'Fixture already completed')
    this.completed.set(fixture.id, { record: structuredClone(record), summary: summarize(snapshot) })
    this.current = null
    this.progress(fixture)
    this.assertInvariants()
    return { ...result }
  }
  private assertInvariants() {
    check(new Set(this.schedule.map(({ id }) => id)).size === this.schedule.length &&
      this.completed.size <= this.schedule.length &&
      (!this.champion || (this.completed.size === this.schedule.length && !this.current)) &&
      (!this.current || this.current.fixture.id === this.next?.id), 'Invalid tournament progression')
  }
  summary(id: string) { return structuredClone(this.completed.get(id)?.summary ?? null) }
  export(): TournamentState {
    return {
      version: 'tournament-state-v1', seed: this.seed, rules: this.rules, franchise: this.franchise,
      records: [...this.completed.values()].map(({ record }) => structuredClone(record)), active: this.active
    }
  }
  static restore(value: unknown) {
    check(typeof value === 'object' && value !== null, 'Invalid tournament state')
    const state = value as TournamentState
    check(state.version === 'tournament-state-v1' && Array.isArray(state.records) &&
      (state.active === null || typeof state.active === 'string'), 'Unknown tournament state contract')
    const manager = new TournamentManager(state.rules, state.seed, state.franchise)
    for (const record of state.records) {
      check(record && typeof record.id === 'string', 'Invalid fixture record')
      const fixture = manager.requireNext(record.id)
      manager.finish(fixture, record, replay(manager.config, fixture, record))
    }
    // An unfinished fixture restarts at the toss with its original seed on resume.
    if (state.active !== null) manager.requireNext(state.active)
    return manager
  }
}
