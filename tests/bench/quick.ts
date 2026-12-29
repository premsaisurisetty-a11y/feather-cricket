import { play } from '../quickFixture'
import { QuickMatch } from '../../src/core/quick/game'
import { release, scripts } from '../../src/core/ball'
import { Random, skill, bowlAI, batAI } from '../../src/core/quick/ai'
import { predict } from '../../src/core/quick/field'

const g = new QuickMatch()
g.toss('bat')
const cpu = skill('Normal'),
  random = new Random(55),
  b = release(scripts[1])
function sample(label: string, n: number, work: (i: number) => number) {
  let guard = 0
  for (let i = 0; i < 100; i++) guard += work(i)
  const start = performance.now()
  for (let i = 0; i < n; i++) guard += work(i)
  console.log(label, ((performance.now() - start) * 1000) / n, 'us', guard)
}
sample('bat', 3000, () => batAI(b, g.field.players, g.situation, cpu, random).wait)
sample('bowl', 3000, (i) => bowlAI(g.situation, cpu, random, i % 12, 80, 'Balanced').index)
sample('prediction', 3000, () => predict(b, g.field.players, 20).seconds)
function heap() {
  global.gc?.()
  return process.memoryUsage().heapUsed
}
function batch(count: number) {
  let ticks = 0,
    balls = 0
  const start = performance.now()
  for (let seed = 0; seed < count; seed++) {
    const result = play({ format: 'Quick Cricket', seed })
    ticks += result.ticks
    balls += result.game.snapshot.innings.reduce((n, s) => n + s.history.length, 0)
  }
  const ms = performance.now() - start
  return { ticks, balls, ms }
}
batch(5)
console.log('warm', heap())
for (let i = 1; i <= 4; i++) console.log(i, batch(25), heap())
