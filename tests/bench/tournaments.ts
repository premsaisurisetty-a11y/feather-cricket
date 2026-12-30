import { gzipSync } from 'node:zlib'
import { clubs } from '../../src/core/teams/clubs'
import { tournamentPreset, type TournamentKind } from '../../src/core/tournaments/config'
import { simulateFixture, TournamentManager } from '../../src/core/tournaments/manager'

function heap() {
  global.gc?.()
  return process.memoryUsage().heapUsed
}
function measure(kind: TournamentKind, seed: number, featherPower: boolean) {
  const rules = { ...tournamentPreset(kind), featherPower }
  const before = heap()
  const start = performance.now()
  const season = new TournamentManager(rules, seed, clubs[0]!.id)
  const initMs = performance.now() - start
  let simulationMs = 0, commitMs = 0, fixtures = 0, totalRuns = 0, totalWickets = 0
  while (season.next) {
    const fixture = season.beginSimulation(season.next.id, true)
    const simStart = performance.now()
    const record = simulateFixture(rules, fixture)
    simulationMs += performance.now() - simStart
    const updateStart = performance.now()
    season.commitSimulation(record)
    void season.tables
    commitMs += performance.now() - updateStart
    fixtures++
    totalRuns += season.summary(fixture.id)!.regulation.reduce((n, innings) => n + innings.runs, 0)
    totalWickets += season.summary(fixture.id)!.players.reduce((n, player) => n + player.outs, 0)
  }
  const state = JSON.stringify(season.export())
  const retained = heap()
  const restoreStart = performance.now()
  const restored = TournamentManager.restore(JSON.parse(state))
  const restoreMs = performance.now() - restoreStart
  if (restored.champion !== season.champion) throw Error('Restored champion differs')
  console.log(JSON.stringify({
    kind, seed, featherPower, fixtures, totalRuns, totalWickets, champion: season.champion,
    initMs, simulationMs, fixturesPerSecond: fixtures * 1000 / simulationMs,
    commitAndTableMs: commitMs / fixtures, restoreMs,
    stateBytes: Buffer.byteLength(state), gzipBytes: gzipSync(state).byteLength,
    heapBefore: before, heapWithStateAndJson: retained
  }))
}
measure('league', 51, false)
measure('league', 51, true)
measure('cup', 51, false)
measure('cup', 51, true)
measure('league', 761, false)
console.log(JSON.stringify({ postBatchHeap: heap() }))
