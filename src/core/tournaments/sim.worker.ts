import { simulateFixture } from './manager'
import type { TournamentRules, Fixture } from './config'

self.onmessage = ({ data }: MessageEvent<{ rules: TournamentRules; fixture: Fixture }>) => {
  try {
    self.postMessage({ record: simulateFixture(data.rules, data.fixture) })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Fixture simulation failed' })
  }
}
