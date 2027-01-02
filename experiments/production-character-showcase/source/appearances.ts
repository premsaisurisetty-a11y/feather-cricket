import { clubs } from '../../../src/core/teams/clubs'

const appearances = clubs.map(club => ({
  species: club.species.toLowerCase(),
  id: club.id,
  name: club.name,
  crest: club.crest,
  kits: club.kits,
  players: club.squad.map(player => ({
    id: player.id,
    name: player.name,
    number: player.number,
    role: player.role,
    starter: club.xi.includes(player.id),
    captain: club.captain === player.id,
    keeper: club.keeper === player.id,
  })),
}))

console.log(JSON.stringify(appearances, null, 2))
