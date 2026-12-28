// Isolated Node workload, outside the pass/fail suites. See PERFORMANCE_REPORT.md.
import { MatchManager } from '../../src/core/rules/match'
import { preset } from '../../src/core/rules/competition'
function side(id: string) {
  const order = Array.from({ length: 11 }, (_, i) => id + i)
  return { id, order, bowlers: order.slice(0, 5) }
}
function simulate(id: number) {
  const m = new MatchManager('bench-' + id, [side('A'), side('B')], preset('Feather T20'))
  m.setup()
  m.toss('A', 'bat')
  m.confirm()
  for (const bowling of ['B', 'A']) {
    m.startInnings()
    for (let i = 0; i < 120; i++) {
      const c = m.prepare(bowling + (Math.floor(i / 6) % 5))
      m.resolve({
        ...c,
        release: { tick: 0, wide: false, noBall: false, frontFoot: false, outside: 2 },
        events:
          i % 3 === 0
            ? [
                { kind: 'bat', tick: 1 },
                { kind: 'attempt', tick: 2 },
                { kind: 'run', tick: 3 },
                { kind: 'dead', tick: 4 }
              ]
            : [{ kind: 'dead', tick: 4 }]
      })
    }
  }
  if (m.stage !== 'RESULTS') throw Error('Incomplete benchmark')
}
function heap() {
  global.gc?.()
  return process.memoryUsage().heapUsed
}
for (let i = 0; i < 50; i++) simulate(i)
const samples = [heap()]
let elapsed = 0
for (let j = 0; j < 5; j++) {
  const start = performance.now()
  for (let i = 0; i < 100; i++) simulate(50 + 100 * j + i)
  elapsed += performance.now() - start
  samples.push(heap())
}
console.log({ gc: !!global.gc, elapsed, deliveries: 120000, perSecond: 120000000 / elapsed, samples })
