import { expect, it } from 'vitest'
import { BenchmarkRun } from '../../src/presentation/benchmark'

it('records active intervals, resource timings and long-frame counts without idle gaps', () => {
  const run = new BenchmarkRun(10)
  run.sample(20, true, 4, 2, 8)
  run.sample(40, true, 2, 1, 4)
  run.sample(100, true, 2, 1, 6)
  run.sample(150, false, 0, 0, 0)
  run.sample(500, true, 0, 0, 2)
  run.stop(550)
  expect(run.summary(800)).toMatchObject({
    durationMs: 540, intervalSamples: 2, activeFps: 25, recentFrameMs: [20, 60],
    longFrames: { over16_67Ms: 2, over33_33Ms: 1, over50Ms: 1 },
    frameMs: { p50: 20, p95: 60, p99: 60 }, simulationMsPerTick: 2, renderMsPerFrame: 5
  })
})
