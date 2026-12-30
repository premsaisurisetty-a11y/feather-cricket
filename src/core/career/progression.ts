import { Bowling } from '../bowling'
import { Practice } from '../practice'
import { QuickMatch } from '../quick/game'
import { check, integer } from '../rules/competition'
import type { Stat } from '../teams/players'
import { TournamentManager } from '../tournaments/manager'
import { emptyPlayer, summarize } from '../tournaments/stats'
import { cosmetics, createEntry, entryLineup, fits, validateAppearance, validateEquipment, type Appearance,
  type CareerEntry, type Cosmetic, type Creator, type Equipment } from './profile'
import { battingSuccess, bowlingSuccess, fieldSuccess, training, trainingLevels, type TrainingId, type TrainingLevel } from './training'

export const careerVersion = 'career-v1'
export const stages = [
  { name: 'Rookie', xp: 0, objective: 'Join a franchise', reward: null },
  { name: 'Rising Star', xp: 16, objective: 'Complete batting training or score four career runs', reward: 'rookie-card' },
  { name: 'Professional', xp: 38, objective: 'Complete one career match', reward: 'sunset-jersey' },
  { name: 'Franchise Icon', xp: 68, objective: 'Take a wicket or reach 12 career runs', reward: 'ember-bat' },
  { name: 'Captain', xp: 98, objective: 'Win a match and play two career matches', reward: 'royal-helmet' },
  { name: 'Champion', xp: 130, objective: 'Win a League or Cup title with a played fixture win', reward: 'victory-lap' },
  { name: 'Feather Legend', xp: 165, objective: 'Play three matches and complete training in two disciplines', reward: 'career-trophy' }
] as const satisfies readonly { name: string; xp: number; objective: string; reward: Cosmetic | null }[]

export const achievements = {
  'first-flight': { name: 'First Flight', objective: 'Win your first career match.' },
  'feather-fury': { name: 'Feather Fury', objective: 'Hit six legal sixes in the same over.' },
  'golden-beak': { name: 'Golden Beak', objective: 'Score 100 runs in one regulation innings.' },
  'nest-defender': { name: 'Nest Defender', objective: 'Win by defending a regulation first-innings total.' },
  'sky-guardian': { name: 'Sky Guardian', objective: 'Take ten confirmed catches.' },
  'spin-master': { name: 'Spin Master', objective: 'Take five bowler-credited wickets with spin.' },
  'perfect-over': { name: 'Perfect Over', objective: 'Complete a regulation maiden over.' },
  'feather-champion': { name: 'Feather Champion', objective: 'Win the Premier League with a career fixture win.' },
  'world-conqueror': { name: 'World Conqueror', objective: 'Win the World Cup with a career fixture win.' },
  'bird-legend': { name: 'Bird Legend', objective: 'Reach Feather Legend.' }
} as const
export type Achievement = keyof typeof achievements
export const achievementReward = 8

type PlayerTotals = ReturnType<typeof emptyPlayer>
export interface CareerStats extends PlayerTotals {
  innings: number
  wins: number
  spinWickets: number
  titles: number
}
export interface Receipt {
  id: string
  kind: 'training' | 'match' | 'title' | 'achievement' | 'stage' | 'purchase'
  label: string
  xp: number
  tokens: number
  at: number
}
export interface TrainingResult {
  id: string
  activity: TrainingId
  level: TrainingLevel
  success: boolean
  at: number
}
export interface CareerRecord {
  runs: number
  wickets: number
  bestInnings: number
  bestBowling: number
}
export interface CareerProfile {
  version: typeof careerVersion
  entry: CareerEntry
  appearance: Appearance
  stage: number
  xp: number
  tokens: number
  inventory: Cosmetic[]
  equipped: Equipment
  stats: CareerStats
  training: TrainingResult[]
  earned: Partial<Record<Achievement, number>>
  ledger: Record<string, Receipt>
  records: Record<string, CareerRecord>
}
export function startCareer(id: string, input: Creator): CareerProfile {
  const entry = createEntry(id, input)
  const totals = emptyPlayer(id)
  return {
    version: careerVersion, entry, appearance: structuredClone(input.appearance),
    stage: 0, xp: 0, tokens: 0, inventory: [], equipped: {},
    stats: { ...totals, innings: 0, wins: 0, spinWickets: 0, titles: 0 },
    training: [], earned: {}, ledger: {}, records: {}
  }
}
function activities(p: CareerProfile, mode: string) {
  return p.training.some((r) => r.success && training[r.activity].mode === mode)
}
export function objectiveMet(p: CareerProfile, stage: number) {
  const s = p.stats
  switch (stage) {
    case 0: return true
    case 1: return activities(p, 'batting') || s.runs >= 4
    case 2: return s.matches >= 1
    case 3: return s.wickets > 0 || s.runs >= 12
    case 4: return s.wins > 0 && s.matches >= 2
    case 5: return s.titles > 0
    case 6: return s.matches >= 3 && new Set(p.training.filter((r) => r.success)
      .map((r) => training[r.activity].mode)).size >= 2
    default: return false
  }
}

const consumedAttempts = new WeakSet<object>()

export class ProgressionManager {
  constructor(readonly profile: CareerProfile, private readonly clock = Date.now) {}
  private award(id: string, kind: Receipt['kind'], label: string, xp: number, tokens: number) {
    const p = this.profile
    check(!Object.hasOwn(p.ledger, id) && Number.isInteger(xp) && xp >= 0 && xp <= 64 &&
      Number.isInteger(tokens) && p.tokens + tokens >= 0, 'Invalid or duplicate reward')
    const receipt = { id, kind, label, xp, tokens, at: this.clock() }
    p.ledger[id] = receipt
    p.xp += xp
    p.tokens += tokens
    return receipt
  }
  private achieve(id: Achievement) {
    if (this.profile.earned[id] !== undefined) return
    const r = this.award('achievement/' + id, 'achievement', achievements[id].name, 0, achievementReward)
    this.profile.earned[id] = r.at
  }
  private advance() {
    const p = this.profile
    while (p.stage < stages.length - 1) {
      const next = stages[p.stage + 1]!
      if (p.xp < next.xp || !objectiveMet(p, p.stage + 1)) break
      p.stage++
      if (next.reward && !p.inventory.includes(next.reward)) p.inventory.push(next.reward)
      this.award('stage/' + p.stage, 'stage', next.name, 4, 4)
      if (p.stage === 4) p.entry.captain = true
      if (p.stage === 6) this.achieve('bird-legend')
    }
  }
  private improve(stat: Stat, amount: number) {
    const ratings = this.profile.entry.player.ratings
    ratings[stat] = Math.min(100, ratings[stat] + amount)
  }
  train(id: string, activity: TrainingId, level: TrainingLevel, source: Practice | Bowling | QuickMatch) {
    const p = this.profile
    check(/^attempt-[a-z0-9-]{1,100}$/.test(id) && Object.hasOwn(training, activity) &&
      trainingLevels.includes(level), 'Invalid training attempt')
    if (Object.hasOwn(p.ledger, id)) return null
    const mode = training[activity].mode
    const evidence = source instanceof Bowling ? source.history[0] : source
    check(evidence && ((mode === 'batting' && source instanceof Practice && source.result) ||
      (mode === 'bowling' && source instanceof Bowling) ||
      (source instanceof QuickMatch && source.options.trainingSide && !source.moving && source.last)),
      'Training attempt is unfinished or mismatched')
    if (consumedAttempts.has(evidence)) return null
    consumedAttempts.add(evidence)
    const success = mode === 'batting' ? battingSuccess(activity, level, source as Practice) :
      mode === 'bowling' ? bowlingSuccess(activity, level, source as Bowling) :
      fieldSuccess(activity, level, source as QuickMatch)
    const first = success && !p.training.some((r) => r.activity === activity && r.level === level && r.success)
    const reward = this.award(id, 'training', training[activity].name, first ? 16 : success ? 3 : 0, first ? 10 : success ? 1 : 0)
    p.training.push({ id, activity, level, success, at: reward.at })
    if (success) this.improve(training[activity].stat, first ? 2 : 1)
    this.advance()
    return { ...reward, success }
  }
  match(game: QuickMatch, mode: 'practice' | 'franchise' | 'league' | 'cup') {
    const p = this.profile
    const player = p.entry.player
    const snapshot = game.match.snapshot()
    const result = snapshot.result
    if (snapshot.stage !== 'RESULTS' || !result || result.kind === 'abandoned' ||
      game.options.career?.player.id !== player.id || game.options.computerOnly ||
      Object.hasOwn(p.ledger, result.id)) return null
    const summary = summarize(snapshot).players.find((v) => v.id === player.id)
    check(summary, 'Career player is missing from the authoritative XI')
    const cards = snapshot.innings.filter((card) => card.round === 0)
    const batting = cards.flatMap((card) => card.battingCard.filter((line) => line.player === player.id && line.entered))
    const bowling = cards.flatMap((card) => card.bowlingCard.filter((line) => line.player === player.id))
    const spin = cards.flatMap((card) => card.history).filter(({ facts, decision }) =>
      facts.bowler === player.id && facts.release.spin && decision.wicket?.bowlerCredit).length
    const sixes = new Map<string, number>()
    for (const card of cards) for (const { facts, decision, balls } of card.history) {
      if (facts.striker !== player.id || !decision.legal || decision.boundary !== 6) continue
      const key = card.id + '/' + Math.floor((balls - 1) / 6)
      sixes.set(key, (sixes.get(key) ?? 0) + 1)
    }
    const win = result.winner === player.team
    const receipt = this.award(result.id, 'match', mode + ' · ' + (win ? 'Victory' : result.kind === 'tie' ? 'Tie' : 'Completed'),
      Math.min(48, 12 + summary.runs + summary.wickets * 5 + summary.catches * 3 + (win ? 12 : 0)),
      Math.min(16, 4 + summary.wickets + summary.catches + (win ? 4 : 0)))
    for (const key of Object.keys(summary) as (keyof PlayerTotals)[])
      if (key !== 'id') p.stats[key] += summary[key]
    p.stats.innings += batting.length
    p.stats.wins += Number(win)
    p.stats.spinWickets += spin
    const key = [mode, game.options.level, snapshot.rules.format, game.options.featherPower ? 'power' : 'classic'].join('/')
    const past = p.records[key] ?? { runs: 0, wickets: 0, bestInnings: 0, bestBowling: 0 }
    p.records[key] = { runs: Math.max(past.runs, summary.runs), wickets: Math.max(past.wickets, summary.wickets),
      bestInnings: Math.max(past.bestInnings, ...batting.map((b) => b.runs)),
      bestBowling: Math.max(past.bestBowling, ...bowling.map((b) => b.wickets)) }
    if (summary.runs) this.improve('power', 1)
    if (summary.wickets) this.improve('pace', 1)
    if (summary.catches) this.improve('reaction', 1)
    if (summary.balls) this.improve('agility', 1)
    if (summary.bowlingBalls) this.improve('stamina', 1)
    if (summary.runOuts) this.improve('throwing', 1)
    if (win) this.achieve('first-flight')
    if ([...sixes.values()].some((v) => v >= 6)) this.achieve('feather-fury')
    if (batting.some((b) => b.runs >= 100)) this.achieve('golden-beak')
    if (win && result.kind === 'runs' && result.round === 0 && cards[0]?.batting === player.team)
      this.achieve('nest-defender')
    if (p.stats.catches >= 10) this.achieve('sky-guardian')
    if (p.stats.spinWickets >= 5) this.achieve('spin-master')
    if (bowling.some((b) => b.maidens > 0)) this.achieve('perfect-over')
    this.advance()
    return receipt
  }
  title(season: TournamentManager) {
    const p = this.profile
    const rules = season.rules
    const final = season.fixtures.at(-1)
    if (season.champion !== p.entry.player.team || !final ||
      !season.fixtures.some((f) => f.result?.winner === p.entry.player.team &&
        p.ledger[f.result.id]?.kind === 'match' && !!season.summary(f.id)?.players.some(({ id }) => id === p.entry.player.id)))
      return null
    const id = final.id + '/career-title'
    if (Object.hasOwn(p.ledger, id)) return null
    const receipt = this.award(id, 'title', rules.kind === 'league' ? 'Premier League title' : 'World Cup title', 34, 20)
    p.stats.titles++
    this.achieve(rules.kind === 'league' ? 'feather-champion' : 'world-conqueror')
    this.advance()
    return receipt
  }
  buy(item: Cosmetic) {
    check(Object.hasOwn(cosmetics, item), 'Unknown cosmetic')
    const p = this.profile
    check(!p.inventory.includes(item) && fits(p.appearance.species, item), 'Already owned or incompatible cosmetic')
    const receipt = this.award('purchase/' + item, 'purchase', cosmetics[item].name, 0, -cosmetics[item].cost)
    p.inventory.push(item)
    return receipt
  }
  equip(item: Cosmetic) {
    const p = this.profile
    check(Object.hasOwn(cosmetics, item) && p.inventory.includes(item) && fits(p.appearance.species, item), 'Cosmetic is unavailable')
    const slot = cosmetics[item].slot
    check(slot, 'This reward does not occupy an equipment slot')
    if (p.equipped[slot] === item) delete p.equipped[slot]
    else p.equipped[slot] = item
  }
}
export function validateCareer(p: CareerProfile) {
  check(p?.version === careerVersion && integer(p.stage, stages.length - 1) &&
    integer(p.xp) && integer(p.tokens), 'Invalid career totals')
  validateAppearance(p.appearance)
  entryLineup(p.entry)
  check(p.entry.player.species === p.appearance.species && p.entry.captain === (p.stage >= 4),
    'Invalid career identity')
  check(Array.isArray(p.inventory) && p.equipped && p.ledger && p.records && p.earned && Array.isArray(p.training),
    'Incomplete career')
  validateEquipment(p.appearance, p.inventory, p.equipped)
  let xp = 0, tokens = 0
  for (const [id, receipt] of Object.entries(p.ledger)) {
    check(receipt.id === id && typeof receipt.label === 'string' && integer(receipt.at) &&
      integer(receipt.xp, 64) && Number.isInteger(receipt.tokens) && receipt.tokens >= -24 && receipt.tokens <= 24 &&
      ['training', 'match', 'title', 'achievement', 'stage', 'purchase'].includes(receipt.kind), 'Invalid receipt')
    xp += receipt.xp
    tokens += receipt.tokens
  }
  check(xp === p.xp && tokens === p.tokens && p.xp >= stages[p.stage]!.xp, 'Reward totals do not reconcile')
  for (const item of p.inventory) {
    const purchase = p.ledger['purchase/' + item]
    check((purchase?.kind === 'purchase' && purchase.tokens === -cosmetics[item].cost && purchase.xp === 0) ||
      stages.slice(0, p.stage + 1).some((stage) => stage.reward === item), 'Cosmetic has no unlock receipt')
  }
  for (const [key, receipt] of Object.entries(p.ledger)) {
    if (receipt.kind === 'achievement') {
      const achievement = key.slice('achievement/'.length) as Achievement
      check(key === 'achievement/' + achievement && Object.hasOwn(achievements, achievement) &&
        p.earned[achievement] === receipt.at && receipt.tokens === achievementReward && receipt.xp === 0,
        'Invalid achievement grant')
    }
    if (receipt.kind === 'title') check(key.endsWith('/career-title') &&
      receipt.xp === 34 && receipt.tokens === 20, 'Invalid title receipt')
    if (receipt.kind === 'stage') {
      const stage = Number(key.slice('stage/'.length))
      check(key === 'stage/' + stage && integer(stage, p.stage) && stage > 0 &&
        receipt.xp === 4 && receipt.tokens === 4, 'Invalid stage receipt')
    }
  }
  check(p.stats?.id === p.entry.player.id && ['matches', 'innings', 'runs', 'balls', 'outs', 'fours', 'sixes',
    'wickets', 'bowlingBalls', 'conceded', 'catches', 'runOuts', 'wins', 'spinWickets', 'titles'].every(
    (key) => integer(p.stats[key as keyof CareerStats] as number)), 'Invalid or missing statistic')
  for (const [key, value] of Object.entries(p.stats))
    if (key !== 'id') check(integer(value as number), 'Invalid career statistic')
  check(p.stats.matches === Object.values(p.ledger).filter((r) => r.kind === 'match').length &&
    p.stats.titles === Object.values(p.ledger).filter((r) => r.kind === 'title').length, 'Career results do not reconcile')
  check(new Set(p.training.map((r) => r.id)).size === p.training.length &&
    p.training.every((r) => Object.hasOwn(training, r.activity) && trainingLevels.includes(r.level) &&
      p.ledger[r.id]?.kind === 'training' && typeof r.success === 'boolean' && r.at === p.ledger[r.id]?.at),
    'Invalid training history')
  for (const [id, stamp] of Object.entries(p.earned))
    check(Object.hasOwn(achievements, id) && p.ledger['achievement/' + id]?.at === stamp, 'Unknown achievement')
  for (const record of Object.values(p.records))
    check(record && Object.values(record).length === 4 && Object.values(record).every((v) => integer(v)), 'Invalid record')
  for (let stage = 1; stage <= p.stage; stage++)
    check(p.ledger['stage/' + stage]?.kind === 'stage' && objectiveMet(p, stage), 'Invalid career stage')
}
