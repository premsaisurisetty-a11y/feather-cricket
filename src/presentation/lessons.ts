export type PracticeMode = 'batting' | 'bowling' | 'quick'
export interface Lesson {
  title: string
  guide: string
  mode: PracticeMode
  goal: string
}
export const lessons: readonly Lesson[] = [
  {
    title: 'Batting timing',
    guide:
      'Start the ball. Press Space or Swing as the timing needle reaches the centre. A Good or Perfect hit completes this lesson.',
    mode: 'batting',
    goal: 'timed'
  },
  {
    title: 'Shot selection',
    guide: 'Choose Defensive block or press S. Time the swing to keep the ball down.',
    mode: 'batting',
    goal: 'block'
  },
  {
    title: 'Bowling target',
    guide:
      'Pick a delivery. Tap the pitch or use the arrows to set the line and length. Press Lock target.',
    mode: 'bowling',
    goal: 'target'
  },
  {
    title: 'Bowling power',
    guide: 'Set a target, lock it, choose your power on the slider and start Run up.',
    mode: 'bowling',
    goal: 'power'
  },
  {
    title: 'Bowling release',
    guide: 'After the run-up, press Release or Space when the marker reaches its green band.',
    mode: 'bowling',
    goal: 'release'
  },
  {
    title: 'Running',
    guide:
      'Start Quick Match and bat. Play into a gap. Press R or Run and make it safely to the next crease.',
    mode: 'quick',
    goal: 'run'
  },
  {
    title: 'Fielding',
    guide:
      'In Quick Match, bowl and chase the ball. Use arrows or drag Move. Press C or Catch for an aerial chance, T or Throw after collecting.',
    mode: 'quick',
    goal: 'field'
  },
  {
    title: 'Feather Power',
    guide:
      'Turn Feather Power On in Quick Match. Earn full charge, then press F or tap the power when eligible.',
    mode: 'quick',
    goal: 'feather'
  },
  {
    title: 'Classic mode',
    guide:
      'Select Off · Classic in Quick Match and finish the toss. Classic disables both teams’ powers.',
    mode: 'quick',
    goal: 'classic'
  },
  {
    title: 'Match rules',
    guide:
      'Six legal balls make an over. A wide adds a run and earns another delivery. Does a wide use up one legal ball?',
    mode: 'quick',
    goal: 'rules'
  }
]
export class Course {
  current = -1
  readonly done = new Set<number>()
  start(i: number) {
    if (lessons[i]) this.current = i
  }
  get lesson() {
    return lessons[this.current]
  }
  observe(goals: readonly string[]) {
    if (!this.lesson || !goals.includes(this.lesson.goal) || this.done.has(this.current)) return false
    this.done.add(this.current)
    return true
  }
  retry() {
    this.done.delete(this.current)
  }
  skip() {
    this.current = -1
  }
}
