export type Modifier =
  | { kind: 'run'; boost: number; curve: 'ramp' | 'pulse' | 'burst' }
  | { kind: 'bat'; impulse?: number; defence?: number; timing?: number; direction?: number }
  | { kind: 'bowl'; spin?: number; precision?: number; pace?: number; extraCost?: number }
  | { kind: 'field'; aerial?: number; slide?: number }

export interface Ability {
  id: string
  team: string
  name: string
  description: string
  icon: string
  cost: number
  ticks: number
  cooldown: number
  modifier: Modifier
  activation: string
  expiry: string
  version: 1
}

function ability(
  id: string,
  team: string,
  name: string,
  icon: string,
  description: string,
  modifier: Modifier,
  ticks = 0
): Ability {
  return {
    id,
    team,
    name,
    icon,
    description,
    modifier,
    cost: 100,
    ticks,
    cooldown: 2,
    activation: name + ' active',
    expiry: name + ' ended',
    version: 1
  }
}

export const abilities = [
  ability(
    'wing-sprint',
    'united',
    'Wing Sprint',
    '↗',
    'Build speed during a run for up to 150 ticks.',
    { kind: 'run', boost: 0.23, curve: 'ramp' },
    150
  ),
  ability(
    'power-smash',
    'challengers',
    'Power Smash',
    '✦',
    'Adds force to a clean, well-timed attacking shot.',
    { kind: 'bat', impulse: 1.21 }
  ),
  ability(
    'sky-catch',
    'titans',
    'Sky Catch',
    '⌃',
    'Extends the selected fielder’s aerial reach near a catchable ball.',
    { kind: 'field', aerial: 0.22 },
    72
  ),
  ability(
    'mystery-spin',
    'strikers',
    'Mystery Spin',
    '⟳',
    'Adds turn to a spin delivery during the run-up.',
    { kind: 'bowl', spin: 1.34 }
  ),
  ability(
    'duck-shield',
    'dynamos',
    'Duck Shield',
    '◇',
    'Softens rebound off a well-timed defensive block.',
    { kind: 'bat', defence: 0.73 }
  ),
  ability(
    'rapid-wings',
    'rangers',
    'Rapid Wings',
    '⇈',
    'Accelerate early and taper off over 114 ticks.',
    { kind: 'run', boost: 0.31, curve: 'pulse' },
    114
  ),
  ability(
    'perfect-focus',
    'guardians',
    'Perfect Focus',
    '◎',
    'Allows two extra ticks for swept contact. Timing grades stay the same.',
    { kind: 'bat', timing: 2 }
  ),
  ability(
    'royal-stroke',
    'emperors',
    'Royal Stroke',
    '⌁',
    'Reduces directional error on clean contact.',
    { kind: 'bat', direction: 0.55 }
  ),
  ability(
    'ice-slide',
    'warriors',
    'Ice Slide',
    '▱',
    'Extends the selected fielder’s slide along the ground.',
    { kind: 'field', slide: 0.28 },
    82
  ),
  ability(
    'precision-delivery',
    'royals',
    'Precision Delivery',
    '⊙',
    'Reduces target scatter during the run-up.',
    { kind: 'bowl', precision: 0.54 }
  ),
  ability(
    'lightning-run',
    'stars',
    'Lightning Run',
    'ϟ',
    'A 54-tick sprint with a sharper burst and extra fatigue.',
    { kind: 'run', boost: 0.49, curve: 'burst' },
    54
  ),
  ability(
    'thunder-ball',
    'giants',
    'Thunder Ball',
    '➤',
    'Adds pace and stamina cost to a seam delivery.',
    { kind: 'bowl', pace: 1.11, extraCost: 5 }
  )
] as const
const directory = new Map(abilities.map((a) => [a.team, a]))
export function powerFor(team: string) {
  const entry = directory.get(team)
  if (!entry) throw Error('Unknown power franchise')
  return entry
}
export function acceleration(mod: Extract<Modifier, { kind: 'run' }>, age: number, ticks: number) {
  const fraction = Math.min(1, Math.max(0, age / ticks))
  if (mod.curve === 'ramp') return mod.boost * Math.min(1, (age + 1) / 42)
  if (mod.curve === 'pulse') return mod.boost * (1 - 0.75 * fraction)
  return mod.boost * (1 - 0.3 * fraction)
}
