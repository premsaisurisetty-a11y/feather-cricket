import appearances from './public/models/appearances.json'

export type Kind = 'pigeon' | 'rooster' | 'eagle' | 'crow' | 'duck' | 'parrot' |
  'owl' | 'peacock' | 'penguin' | 'flamingo' | 'sparrow' | 'ostrich'
export const roster = appearances.map(club => ({ ...club, species: club.species as Kind }))
export const entries = new Map(roster.map(club => [club.species, club]))
export const isPilot = (kind: Kind) => kind === 'pigeon' || kind === 'rooster'
export const crestUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

export const traits: Record<Kind, [string, string]> = {
  pigeon: ['Control and placement', 'Raw pace'],
  rooster: ['Expressive pace and attacking play', 'Recovery after explosive effort'],
  eagle: ['Power hitting and aerial reach', 'Tight turning radius'],
  crow: ['Quick pickups and measured placement', 'Heavy lofted hitting'],
  duck: ['Low catches and steady keeping', 'Long throws'],
  parrot: ['Agility and creative stroke placement', 'Pure bowling speed'],
  owl: ['Patient timing and calm catching', 'Burst acceleration'],
  peacock: ['Elegant drives and controlled spin', 'Quick changes of direction'],
  penguin: ['Close keeping and low defensive work', 'Long-distance pursuit'],
  flamingo: ['Reach and high catches', 'Compact low pickups'],
  sparrow: ['Quick running and reaction', 'Power and aerial reach'],
  ostrich: ['Long stride and high release', 'Sharp turns at full pace'],
}

export const stageFrame: Partial<Record<Kind, [number, number, number]>> = {
  eagle: [1.02, 4.2, 1.58], duck: [.85, 3.7, 1.34], owl: [.87, 3.9, 1.34],
  peacock: [1.03, 4.4, 1.65], penguin: [.74, 3.6, 1.23],
  flamingo: [1.15, 4.7, 1.88], sparrow: [.72, 3.6, 1.18], ostrich: [1.21, 4.9, 1.98],
}

export function lineup(form: number, selected: Kind) {
  if (form === 12) return roster.map((club, index) => ({
    kind: club.species, x: (index % 6 - 2.5) * 1.56, z: index < 6 ? 1.45 : -1.45,
    detail: '2', equipment: 'uniform',
  }))
  const spots = [
    { x: -.75, z: 0, equipment: 'batting' }, { x: .75, z: 0, equipment: 'uniform' },
    { x: 0, z: -1.65, equipment: 'batting' }, { x: -2, z: -2, equipment: 'keeping' },
    { x: 2, z: -2, equipment: 'uniform' }, { x: -3.5, z: -3.4, equipment: 'uniform' },
    { x: 3.5, z: -3.4, equipment: 'uniform' }, { x: -4.9, z: -6, equipment: 'uniform' },
    { x: 4.9, z: -6, equipment: 'uniform' }, { x: -2.8, z: -6, equipment: 'uniform' },
    { x: 2.8, z: -6, equipment: 'uniform' }, { x: -1.1, z: -6, equipment: 'uniform' },
    { x: 1.1, z: -6, equipment: 'uniform' },
  ]
  return spots.slice(0, form).map((spot, index) => ({
    ...spot, kind: index === 0 ? selected : roster[index % roster.length].species,
    detail: index < 2 ? '0' : index < 5 ? '1' : '2',
    equipment: form === 11 ? (index === 3 ? 'keeping' : 'uniform')
      : form === 5 ? (index === 0 || index === 2 ? 'uniform' : spot.equipment) : spot.equipment,
  }))
}
