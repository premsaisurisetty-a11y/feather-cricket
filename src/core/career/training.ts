import { timing, type Practice } from '../practice'
import type { Bowling } from '../bowling'
import type { QuickMatch } from '../quick/game'
import type { Stat } from '../teams/players'

export const training = {
  timing: { name: 'Batting timing', mode: 'batting', stat: 'timing', objective: 'Make contact with a Good or Perfect swing.' },
  selection: { name: 'Shot selection', mode: 'batting', stat: 'control', objective: 'Reach the rope with a ground stroke.' },
  defence: { name: 'Defensive batting', mode: 'batting', stat: 'defence', objective: 'Make contact with a defensive block and protect the wicket.' },
  power: { name: 'Power hitting', mode: 'batting', stat: 'power', objective: 'Hit over the rope on the full for six.' },
  accuracy: { name: 'Bowling accuracy', mode: 'bowling', stat: 'accuracy', objective: 'Bounce the ball within 0.55 m of the selected target.' },
  swing: { name: 'Swing bowling', mode: 'bowling', stat: 'swing', objective: 'Land an in-swing or out-swing delivery within 0.65 m.' },
  spin: { name: 'Spin bowling', mode: 'bowling', stat: 'spin', objective: 'Land an off-spin or leg-spin delivery within 0.65 m.' },
  catching: { name: 'Catching', mode: 'field', stat: 'catching', objective: 'Use the manual catch control and take a fair catch against the AI.' },
  ground: { name: 'Ground fielding', mode: 'field', stat: 'throwing', objective: 'Collect a grounded ball and queue a throw or break the wicket.' },
  running: { name: 'Running', mode: 'running', stat: 'running', objective: 'Manually call and complete at least one run off the bat.' },
  awareness: { name: 'Match awareness', mode: 'running', stat: 'composure', objective: 'Bowl first, read the target and successfully complete the chase.' }
} as const satisfies Record<string, { name: string; mode: string; stat: Stat; objective: string }>
export type TrainingId = keyof typeof training
export const trainingLevels = ['Guided', 'Standard', 'Advanced'] as const
export type TrainingLevel = (typeof trainingLevels)[number]
export function battingSuccess(id: TrainingId, difficulty: TrainingLevel, p: Practice) {
  if (!p.result || !p.impact || !p.swing) return false
  const grade = timing(p.swing.delta)
  if (id === 'timing') return grade === 'Perfect' || (grade === 'Good' && difficulty !== 'Advanced')
  if (id === 'selection') return p.result === 'Four'
  if (id === 'defence') return p.swing.stroke === 'Defensive block' && p.result !== 'Stumps'
  return id === 'power' && p.result === 'Six'
}
export function bowlingSuccess(id: TrainingId, difficulty: TrainingLevel, b: Bowling) {
  const ball = b.history[0]
  if (!ball || !ball.landing) return false
  const adjust = difficulty === 'Guided' ? 0.18 : difficulty === 'Advanced' ? -0.15 : 0
  if (id === 'accuracy') return ball.error <= 0.55 + adjust
  if (id === 'swing') return ['In-swing', 'Out-swing'].includes(ball.name) && ball.error <= 0.65 + adjust
  return id === 'spin' && ['Off-spin', 'Leg-spin'].includes(ball.name) && ball.error <= 0.65 + adjust
}
export function fieldSuccess(id: TrainingId, difficulty: TrainingLevel, game: QuickMatch) {
  if (!game.last || game.moving) return false
  const events = game.events.filter((e) => e.tick <= game.last!.deadTick)
  if (id === 'catching') return game.card.fielding === game.options.team &&
    game.last.wicket?.kind === 'caught' && events.some((e) => e.kind === 'catch' && e.fair && e.controlled)
  if (id === 'ground') return game.card.fielding === game.options.team &&
    events.some((e) => e.kind === 'ground') &&
    (game.field.manualReturn || game.last.wicket?.kind === 'runOut')
  if (id === 'running') return game.batting && game.last.bat > 0 &&
    events.filter((e) => e.kind === 'run').length >= (difficulty === 'Advanced' ? 2 : 1)
  return id === 'awareness' && game.batting && game.card.target !== null && game.card.score >= game.card.target
}
