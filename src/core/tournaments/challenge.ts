import { defaults, QuickMatch } from '../quick/game'
import type { Level } from '../quick/ai'
import { check, preset, type Format } from '../rules/competition'
import { getVenue } from '../venues'

export const challenges = {
  spin: { title: 'Spin challenge', description: 'Alternate off-spin and leg-spin on a dry pitch.', deliveries: [4, 5] },
  pace: { title: 'Pace challenge', description: 'Face fast bowling and bouncers at high effort.', deliveries: [0, 7] },
  yorker: { title: 'Yorker challenge', description: 'Dig out full, fast balls aimed at your toes.', deliveries: [6] },
  power: { title: 'Power-hitting challenge', description: 'Attack full lengths against a boundary-protection field.', deliveries: [9, 8] },
  precision: { title: 'Precision challenge', description: 'Find the gaps against swing and an aggressive field.', deliveries: [2, 3] },
  wind: { title: 'Wind challenge', description: 'Read a gusting crosswind against mixed lengths.', deliveries: [10, 11, 8] }
} as const
export type ChallengeId = keyof typeof challenges
export const challengeVersion = 'six-challenge-v1'
export const scoring = 'Total runs from the authoritative innings, including extras. Wides and no-balls do not use the legal-ball allowance.'
export const ballLimits = { 6: 'Super Over', 12: 'Quick Cricket', 30: 'Short Match' } as const satisfies Record<number, Format>
export interface ChallengeSettings {
  id: ChallengeId
  balls: keyof typeof ballLimits
  team: string
  opponent: string
  level: Level
  venue: string
  featherPower: boolean
}
const challengeGames = new WeakMap<QuickMatch, string>()
const settingsKey = (s: ChallengeSettings) => JSON.stringify([challengeVersion, s.id, s.balls, s.team,
  s.opponent, s.level, s.venue, s.featherPower])

export function sixChallenge(settings: ChallengeSettings, seed: number) {
  check(Object.hasOwn(challenges, settings.id) && Object.hasOwn(ballLimits, settings.balls), 'Unknown challenge')
  const venue = getVenue(settings.venue)
  const { id } = settings
  const conditions = {
    ...venue.conditions,
    seed,
    ...(id === 'spin' ? { pitch: 'Dry' as const } : {}),
    ...(id === 'wind' ? { weather: 'Windy' as const, wind: { speed: 9, direction: 90, gust: 3 } } : {})
  }
  const format = ballLimits[settings.balls]
  const game = new QuickMatch({
    ...defaults,
    team: settings.team, opponent: settings.opponent, level: settings.level,
    format, featherPower: settings.featherPower, environment: conditions, seed,
    challenge: {
      deliveries: challenges[id].deliveries,
      ...(id === 'pace' ? { effort: 0.96 } : {}),
      ...(id === 'power' ? { formation: 'Boundary protection' as const } : {}),
      ...(id === 'precision' ? { formation: 'Aggressive' as const } : {})
    }
  }, venue.boundary, preset(format, { wickets: 10 }))
  challengeGames.set(game, settingsKey(settings))
  return game
}
export interface ChallengeBest { key: string; score: number }
export class ChallengeScores {
  private readonly results = new Map<string, number>()
  record(settings: ChallengeSettings, game: QuickMatch) {
    const result = game.match.snapshot()
    const innings = result.innings[0]
    check(challengeGames.get(game) === settingsKey(settings) && result.stage === 'INNINGS_BREAK' && result.innings.length === 1 &&
      innings?.complete, 'Challenge innings is unfinished or mismatched')
    const key = settingsKey(settings)
    const best = Math.max(this.results.get(key) ?? 0, innings.score)
    this.results.set(key, best)
    return { score: innings.score, balls: innings.balls, wickets: innings.wickets, best }
  }
  best(settings: ChallengeSettings) { return this.results.get(settingsKey(settings)) }
  export(): ChallengeBest[] { return [...this.results].map(([key, score]) => ({ key, score })) }
  restore(records: ChallengeBest[]) {
    this.results.clear()
    for (const { key, score } of records) this.results.set(key, score)
  }
}
