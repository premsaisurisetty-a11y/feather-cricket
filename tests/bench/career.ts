import { gzipSync } from 'node:zlib'
import { clubs } from '../../src/core/teams/clubs'
import { scripts } from '../../src/core/ball'
import { Practice } from '../../src/core/practice'
import { cosmetics, startingAppearance, type Cosmetic } from '../../src/core/career/profile'
import { ProgressionManager, startCareer } from '../../src/core/career/progression'
import { simulateFixture, TournamentManager } from '../../src/core/tournaments/manager'
import { tournamentPreset } from '../../src/core/tournaments/config'
import { blankSave, migrateSave } from '../../src/persistence/saves'

const sample = blankSave()
const before = process.memoryUsage().heapUsed
const p = startCareer('career-bench', {
  name: 'Ari Quill', team: clubs[0]!.id, appearance: startingAppearance, number: 99,
  bat: 'Right', role: 'Opening batter', style: 'Medium pace'
})
sample.career = p
const rewards = new ProgressionManager(p, () => 42)
for (let i = 0; i < 150; i++) {
  const delivery = new Practice(scripts[0])
  while (!delivery.result) {
    if (delivery.tick === delivery.target) delivery.play({ stroke: 'Straight drive', aim: 0, power: 1, hand: 1 })
    delivery.step()
  }
  rewards.train('attempt-' + i, 'timing', 'Guided', delivery)
}
for (const item of Object.keys(cosmetics) as Cosmetic[])
  if (!p.inventory.includes(item)) rewards.buy(item)
const careerBytes = Buffer.byteLength(JSON.stringify(sample))
for (const kind of ['league', 'cup'] as const) {
  const rules = tournamentPreset(kind)
  const season = new TournamentManager(rules, 51, p.entry.player.team)
  const partial = []
  while (season.next) {
    const fixture = season.beginSimulation(season.next.id, true)
    season.commitSimulation(simulateFixture(rules, fixture))
    if ([1, 10].includes(season.fixtures.filter((f) => f.result).length))
      partial.push(Buffer.byteLength(JSON.stringify(season.export())))
  }
  sample.seasons[kind] = season.export()
  console.log(JSON.stringify({ kind, journalBytes: Buffer.byteLength(JSON.stringify(sample.seasons[kind])), partial }))
}
const serializeStart = performance.now()
const json = JSON.stringify(sample)
const serializationMs = performance.now() - serializeStart
const loadStart = performance.now()
const restored = migrateSave(JSON.parse(json))
const loadMs = performance.now() - loadStart
const old = { ...sample, version: 1 }
const migrationStart = performance.now()
const migrated = migrateSave(old)
const migrationMs = performance.now() - migrationStart
global.gc?.()
console.log(JSON.stringify({
  careerBytes, trials: restored.career?.training.length, items: migrated.career?.inventory.length,
  bytes: Buffer.byteLength(json), gzipBytes: gzipSync(json).byteLength, serializationMs, loadMs, migrationMs,
  heapBeforeBytes: before, restoredHeapBytes: process.memoryUsage().heapUsed
}))
