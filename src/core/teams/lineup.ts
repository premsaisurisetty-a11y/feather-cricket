import { check, validateTeams, type CompetitionRules } from '../rules/competition'
import { club, clubs, light, player, players, type Franchise, type Strip } from './clubs'
import { attributes, roles, canBowl, type Player } from './players'
export interface Lineup {
  id: string
  order: string[]
  captain: string
  deputy: string
  keeper: string
  kit: Strip
}
export function lineup(c: Franchise, kit: Strip = 'Home'): Lineup {
  return { id: c.id, order: [...c.xi], captain: c.captain, deputy: c.deputy, keeper: c.keeper, kit }
}
export function roster(l: Lineup, guest?: Player) {
  const c = club(l.id)
  check(l.kit === 'Home' || l.kit === 'Away', 'Select a kit')
  check(l.order.length === 11 && new Set(l.order).size === 11, 'Select eleven unique players')
  const resolve = (id: string) => guest?.id === id ? guest : player(id)
  const xi = l.order.map(resolve)
  check(
    xi.every((p) => p.team === c.id && (p === guest || p.species === c.species)),
    'Invalid team affiliation'
  )
  check(
    l.captain !== l.deputy && [l.captain, l.deputy].every((id) => l.order.includes(id)),
    'Select two different leaders in the XI'
  )
  check(l.order.includes(l.keeper) && resolve(l.keeper).role === 'Wicketkeeper', 'Select a wicketkeeper')
  return { id: l.id, order: l.order.slice(), bowlers: xi.filter(canBowl).map((p) => p.id) }
}
export function matchup(home: Lineup, away: Lineup, rules: CompetitionRules, guest?: Player) {
  check(home.id !== away.id, 'Choose a different opponent')
  const teams: [ReturnType<typeof roster>, ReturnType<typeof roster>] = [roster(home, guest), roster(away)]
  validateTeams(teams, rules)
  const first = club(home.id).kits[home.kit],
    other = club(away.id).kits
  const distance = (k: Strip) => Math.abs(light(first.shirt) - light(other[k].shirt))
  const swap = away.kit === 'Away' ? 'Home' : 'Away'
  const choice = distance(away.kit) < 0.3 && distance(swap) > distance(away.kit) ? swap : away.kit
  const second = other[choice]
  // Mid-tone home shirts can clash with both opponent strips. Use the contrast bib.
  const contrast =
    distance(choice) < 0.25
      ? {
          ...second,
          shirt: first.ink,
          helmet: first.ink,
          ink: light(first.ink) > 0.5 ? '#101936' : '#ffffff',
          accent: other.Home.shirt
        }
      : second
  return {
    teams,
    kits: { [home.id]: first, [away.id]: contrast },
    opponentKit: contrast === second ? choice : 'Contrast'
  }
}
export function validateCatalog() {
  check(
    clubs.length === 12 &&
      new Set(clubs.map((c) => c.id)).size === 12 &&
      players.size === clubs.reduce((n, c) => n + c.squad.length, 0),
    'Duplicate IDs'
  )
  for (const c of clubs) {
    check(
      new Set([...c.xi, ...c.reserves]).size === c.squad.length &&
        new Set(c.squad.map((p) => p.number)).size === c.squad.length,
      'Invalid squad'
    )
    for (const id of [...c.xi, ...c.reserves]) {
      const p = player(id)
      check(
        p.team === c.id &&
          p.species === c.species &&
          roles.includes(p.role) &&
          p.number > 0 &&
          p.number <= 99,
        'Invalid profile'
      )
      check(
        [...attributes.map((k) => p.ratings[k]), p.form, p.experience, p.confidence].every(
          (v) => Number.isInteger(v) && v >= 1 && v <= 100
        ),
        'Invalid rating'
      )
    }
    roster(lineup(c))
  }
}
validateCatalog()
