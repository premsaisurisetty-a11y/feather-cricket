import type { advance, Point } from '../ball'
import { fromPhysics, type Context, type DeliveryFacts, type Event } from './facts'
import { check, integer } from './competition'

// Bind to the existing advance() bounce callback, blade callback and return value.
// A caller supplies the ordered simulation timestamps and any umpiring evidence.
export class EvidenceRecorder {
  private readonly events: Event[] = []
  constructor(
    private readonly context: Context,
    private readonly release: DeliveryFacts['release']
  ) {}
  observe(event: Event) {
    check(
      integer(event.tick) && event.tick >= (this.events.at(-1)?.tick ?? this.release.tick),
      'Observation out of order'
    )
    this.events.push(structuredClone(event))
  }
  bounce(tick: number) {
    return (point: Point) => {
      check([point.x, point.y, point.z].every(Number.isFinite), 'Invalid ground observation')
      this.observe({ kind: 'ground', tick })
    }
  }
  strike(tick: number) {
    this.observe({ kind: 'bat', tick })
  }
  outcome(
    tick: number,
    event: ReturnType<typeof advance>,
    breakEvidence?: Omit<Extract<Event, { kind: 'break' }>, 'kind' | 'tick'>
  ) {
    if (event === 'Four' || event === 'Six') this.observe({ kind: 'boundary', tick })
    if (event === 'Stumps') {
      check(breakEvidence, 'Missing wicket evidence')
      this.observe({ ...breakEvidence, kind: 'break', tick })
    }
  }
  finish(deadTick: number) {
    return fromPhysics(this.context, {
      release: this.release,
      events: [...this.events, { kind: 'dead', tick: deadTick }]
    })
  }
}
