import type { CareerEntry } from '../career/profile'
import type { Config } from '../../characters/rig'
import { levels, Random, type Level } from '../quick/ai'
import { defaults, QuickMatch, type Options } from '../quick/game'
import { check, formats, integer, preset, type Format } from '../rules/competition'
import { club, clubs } from '../teams/clubs'
import { flagship, getVenue, venues } from '../venues'

export type TournamentKind = 'league' | 'cup'
export interface PointsPolicy {
  win: number
  loss: number
  tie: number
  abandoned: number
}
export interface TournamentRules {
  version: 'tournament-v1'
  status: 'proposed'
  kind: TournamentKind
  format: Format
  teams: string[]
  groups: number
  legs: number
  qualify: number
  points: PointsPolicy
  groupSuperOvers: number
  knockoutSuperOvers: 'repeat'
  venue: 'home' | 'neutral'
  level: Level
  featherPower: boolean
}
export const competitionNames: Record<TournamentKind, string> = {
  league: 'Feather Premier League',
  cup: 'Feather World Cup'
}
export function tournamentPreset(kind: TournamentKind): TournamentRules {
  return {
    version: 'tournament-v1',
    status: 'proposed',
    kind,
    format: 'Quick Cricket',
    teams: clubs.map(({ id }) => id),
    groups: kind === 'cup' ? 4 : 1,
    legs: 1,
    qualify: kind === 'cup' ? 2 : 4,
    points: { win: 2, loss: 0, tie: 1, abandoned: 1 },
    groupSuperOvers: 0,
    knockoutSuperOvers: 'repeat',
    venue: kind === 'cup' ? 'neutral' : 'home',
    level: 'Normal',
    featherPower: false
  }
}
export function validateTournamentRules(rules: TournamentRules) {
  check(rules?.version === 'tournament-v1' && rules.status === 'proposed' &&
    Object.hasOwn(competitionNames, rules.kind), 'Unknown tournament rules')
  check(Array.isArray(rules.teams) && rules.teams.length >= 4 && rules.teams.length <= clubs.length &&
    new Set(rules.teams).size === rules.teams.length &&
    rules.teams.every((id) => clubs.some((c) => c.id === id)), 'Invalid tournament entries')
  check(integer(rules.groups, rules.teams.length / 2) && rules.groups > 0 &&
    (rules.kind === 'league' ? rules.groups === 1 : rules.groups > 1) &&
    rules.teams.length % rules.groups === 0, 'Invalid group count')
  const bracket = rules.qualify * rules.groups
  check(integer(rules.qualify, rules.teams.length / rules.groups) && rules.qualify > 0 &&
    [2, 4, 8].includes(bracket), 'Invalid qualification slots')
  check(integer(rules.legs, 2) && rules.legs > 0 &&
    integer(rules.groupSuperOvers, 100) && rules.knockoutSuperOvers === 'repeat', 'Invalid fixture policy')
  check(rules.points && (['win', 'loss', 'tie', 'abandoned'] as const).every((key) =>
    integer(rules.points[key], 20)) && rules.points.win > rules.points.loss, 'Invalid points policy')
  check(Object.hasOwn(formats, rules.format) && levels.includes(rules.level) &&
    ['home', 'neutral'].includes(rules.venue) && typeof rules.featherPower === 'boolean',
    'Invalid match settings')
}

export interface Fixture {
  id: string
  stage: 'group' | 'knockout'
  round: number
  group: number | null
  home: string
  away: string
  venue: string
  seed: number
}
export function shuffled<T>(values: readonly T[], seed: number): T[] {
  const items = [...values]
  const random = new Random(seed)
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random.next() * (i + 1))
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return items
}
export function fixtureVenue(rules: TournamentRules, home: string, seed: number) {
  return rules.venue === 'home'
    ? venues.find((venue) => venue.name === club(home).ground) ?? flagship
    : venues[seed % venues.length]!
}
export function fixtureMatch(rules: TournamentRules, fixture: Fixture, player: string, computerOnly = false, career?: CareerEntry, look?: Partial<Config>) {
  check(player === fixture.home || player === fixture.away, 'Franchise is outside this fixture')
  const venue = getVenue(fixture.venue)
  const options: Options = {
    ...defaults,
    matchId: fixture.id,
    team: player,
    opponent: player === fixture.home ? fixture.away : fixture.home,
    seed: fixture.seed,
    format: rules.format,
    level: rules.level,
    featherPower: rules.featherPower,
    computerOnly,
    ...(career ? { career } : {}),
    ...(look ? { careerLook: look } : {}),
    environment: { ...venue.conditions, seed: fixture.seed }
  }
  return new QuickMatch(options, venue.boundary, preset(rules.format, {
    superOvers: fixture.stage === 'group' ? rules.groupSuperOvers : rules.knockoutSuperOvers
  }))
}
