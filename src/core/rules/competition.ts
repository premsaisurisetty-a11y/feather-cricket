export const formats = {
  'Super Over': 1,
  'Quick Cricket': 2,
  'Short Match': 5,
  'Standard Match': 10,
  'Feather T20': 20
} as const
export type Format = keyof typeof formats
export interface CompetitionRules {
  version: 'feather-arcade-v1'
  format: Format
  overs: number
  wickets: number
  quota: number
  consecutive: boolean
  powerplay: number
  outsideEarly: number
  outsideLate: number
  freeHits: boolean
  wide: number
  noBall: number
  superOvers: number | 'repeat'
}
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason)
}
export function integer(n: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= 0 && n <= max
}
export function preset(
  format: Format,
  options: Partial<Omit<CompetitionRules, 'format' | 'version' | 'overs'>> = {}
): CompetitionRules {
  const overs = formats[format]
  const rules: CompetitionRules = {
    version: 'feather-arcade-v1',
    format,
    overs,
    wickets: overs === 1 ? 2 : 10,
    quota: Math.ceil(overs / 5),
    consecutive: false,
    powerplay: overs === 1 ? 0 : Math.ceil(0.3 * overs),
    outsideEarly: 2,
    outsideLate: 5,
    freeHits: true,
    wide: 1,
    noBall: 1,
    superOvers: 0,
    ...options
  }
  validateRules(rules)
  return rules
}
export function validateRules(r: CompetitionRules) {
  check(
    r.version === 'feather-arcade-v1' &&
      Object.hasOwn(formats, r.format) &&
      r.overs === formats[r.format],
    'Unknown competition'
  )
  check(
    integer(r.quota, r.overs) && r.quota > 0 && integer(r.wickets, 10) && r.wickets > 0,
    'Invalid limits'
  )
  check(
    integer(r.powerplay, r.overs) &&
      integer(r.outsideEarly, 9) &&
      integer(r.outsideLate, 9) &&
      r.outsideEarly <= r.outsideLate,
    'Invalid field restrictions'
  )
  check(
    [r.wide, r.noBall].every((n) => integer(n, 5) && n > 0) &&
      typeof r.freeHits === 'boolean' &&
      typeof r.consecutive === 'boolean',
    'Invalid policy'
  )
  check(r.superOvers === 'repeat' || integer(r.superOvers, 100), 'Invalid tie policy')
}
export function tieRules(r: CompetitionRules) {
  return preset('Super Over', {
    freeHits: r.freeHits,
    noBall: r.noBall,
    wide: r.wide,
    outsideLate: r.outsideLate,
    outsideEarly: 0
  })
}
export type Team = { id: string; order: string[]; bowlers: string[] }
export function validateTeams(teams: [Team, Team], r: CompetitionRules) {
  const ids = new Set<string>()
  check(teams.length === 2, 'Two teams required')
  for (const team of teams) {
    check(team.order.length >= 2 && team.order.length <= 11, 'Invalid lineup')
    for (const id of [team.id, ...team.order]) {
      check(typeof id === 'string' && id.trim() && !ids.has(id), 'Duplicate or missing ID')
      ids.add(id)
    }
    check(
      team.bowlers.every((id) => team.order.includes(id)) &&
        new Set(team.bowlers).size === team.bowlers.length,
      'Invalid bowling roster'
    )
    check(
      team.bowlers.length * r.quota >= r.overs &&
        (r.consecutive || r.overs === 1 || team.bowlers.length >= 2),
      'Insufficient bowlers'
    )
  }
}
export const notation = (balls: number) => Math.floor(balls / 6) + '.' + (balls % 6)
export const fieldLimit = (r: CompetitionRules, balls: number) =>
  balls < 6 * r.powerplay ? r.outsideEarly : r.outsideLate
