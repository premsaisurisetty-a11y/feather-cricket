import { check, integer } from '../core/rules/competition'
import { club } from '../core/teams/clubs'
import { getVenue } from '../core/venues'
import { levels } from '../core/quick/ai'
import { ballLimits, challenges, challengeVersion, type ChallengeBest } from '../core/tournaments/challenge'
import { TournamentManager, type TournamentState } from '../core/tournaments/manager'
import type { TournamentKind } from '../core/tournaments/config'
import { validateCareer, type CareerProfile } from '../core/career/progression'

export interface SavedGame {
  version: 2
  revision: number
  career: CareerProfile | null
  seasons: Partial<Record<TournamentKind, TournamentState>>
  challenges: ChallengeBest[]
}
export const blankSave = (): SavedGame => ({ version: 2, revision: 0, career: null, seasons: {}, challenges: [] })
export class FutureSave extends Error {}
export class SaveConflict extends Error {}

export function migrateSave(raw: unknown, validateJournal = true): SavedGame {
  check(raw !== null && typeof raw === 'object', 'Save is not a record')
  if ('version' in raw && raw.version === 'tournament-state-v1') {
    const season = raw as TournamentState
    return validateSave({ ...blankSave(), seasons: { [season.rules.kind]: structuredClone(season) } }, validateJournal)
  }
  const source = structuredClone(raw) as SavedGame & { version: number }
  if (source.version > 2) throw new FutureSave('This save requires a newer version. Export a backup before replacing it.')
  // The first envelope stored the career and seasons; challenge bests were introduced in v2.
  if ((source.version as number) === 1)
    return validateSave({ ...source, version: 2, challenges: [] }, validateJournal)
  return validateSave(source, validateJournal)
}

export function validateSave(s: SavedGame, validateJournal = true): SavedGame {
  check(s.version === 2 && integer(s.revision) && s.seasons && Array.isArray(s.challenges), 'Unknown save schema')
  if (s.career !== null) validateCareer(s.career)
  for (const [kind, season] of Object.entries(s.seasons)) {
    check((kind === 'league' || kind === 'cup') && season.rules.kind === kind, 'Unknown competition in save')
    if (validateJournal) TournamentManager.restore(season)
    for (const record of season.records)
      if (record.career) check(record.career.player.id === s.career?.entry.player.id &&
        record.career.player.team === season.franchise, 'Tournament career roster is inconsistent')
  }
  const keys = new Set<string>()
  for (const { key, score } of s.challenges) {
    check(typeof key === 'string' && integer(score) && !keys.has(key), 'Invalid challenge best')
    const settings = JSON.parse(key)
    check(Array.isArray(settings) && settings.length === 8 && settings[0] === challengeVersion &&
      Object.hasOwn(challenges, settings[1]) && Object.hasOwn(ballLimits, settings[2]) &&
      settings[3] !== settings[4] && levels.includes(settings[5]) &&
      typeof settings[7] === 'boolean' && JSON.stringify(settings) === key, 'Unknown challenge configuration')
    club(settings[3]); club(settings[4]); getVenue(settings[6])
    keys.add(key)
  }
  return s
}

export interface SaveStore {
  read(): Promise<{ current: unknown; backup: unknown }>
  commit(next: SavedGame, expected: number, preserveBackup?: boolean): Promise<void>
}
const request = <T>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  r.onsuccess = () => resolve(r.result)
  r.onerror = () => reject(r.error ?? Error('Storage request failed'))
})
export async function indexedStore(): Promise<SaveStore> {
  const opening = indexedDB.open('feather-cricket', 1)
  opening.onupgradeneeded = () => opening.result.createObjectStore('progress')
  const db = await Promise.race([
    request(opening),
    new Promise<never>((_, reject) => { opening.onblocked = () => reject(Error('Storage upgrade is blocked')) })
  ])
  db.onversionchange = () => db.close()
  return {
    async read() {
      const store = db.transaction('progress').objectStore('progress')
      const [current, backup] = await Promise.all([request(store.get('current')), request(store.get('backup'))])
      return { current, backup }
    },
    commit(next, expected, preserveBackup) {
      return new Promise<void>((resolve, reject) => {
        const tx = db.transaction('progress', 'readwrite')
        const store = tx.objectStore('progress')
        let failure: unknown
        tx.oncomplete = () => resolve()
        tx.onabort = () => reject(failure ?? tx.error ?? Error('Save transaction aborted'))
        const prior = store.get('current')
        prior.onsuccess = () => {
          const current = prior.result
          if ((integer(current?.revision) ? current.revision : 0) !== expected) {
            failure = new SaveConflict('Another tab changed this save. Reload before saving again.')
            tx.abort()
            return
          }
          // Corrupt data is retained. It never replaces the verified recovery copy.
          if (current !== undefined) {
            try {
              if (preserveBackup) store.put(current, 'recovery')
              else {
                migrateSave(current, false)
                store.put(current, 'backup')
              }
            } catch {
              store.put(current, 'recovery')
            }
          }
          store.put(next, 'current')
        }
      })
    }
  }
}

export class SaveManager {
  data = blankSave()
  status = 'Opening career storage…'
  private store: SaveStore | undefined
  private blocked = false
  private persistedRevision = 0
  private pending: SavedGame | undefined
  private flushing: Promise<void> | undefined
  private preserveBackup = false
  private original: unknown
  private opening: Promise<void> | undefined
  constructor(private readonly openStore = indexedStore) {}
  ready() {
    return this.opening ??= this.load()
  }
  private async load() {
    try {
      this.store = await this.openStore()
      const { current, backup } = await this.store.read()
      this.original = current
      if (current === undefined) {
        this.status = 'Local storage ready'
        return
      }
      let recovered = false
      try {
        this.data = migrateSave(current)
      } catch (error) {
        if (error instanceof FutureSave) throw error
        this.data = migrateSave(backup)
        recovered = true
      }
      this.persistedRevision = typeof current === 'object' && current !== null &&
        'revision' in current && integer(current.revision as number) ? current.revision as number : 0
      this.preserveBackup = recovered
      this.status = recovered ? 'Recovered the previous valid save' : 'Local save restored'
      if (recovered || (current as SavedGame).version !== 2) await this.persist()
    } catch (error) {
      this.blocked = this.original !== undefined || error instanceof FutureSave
      this.status = this.blocked ? 'Save needs recovery. Stored data was preserved.' :
        'Storage unavailable. Progress is session-only. Export a backup to keep it.'
      this.store = undefined
    }
  }
  persist() {
    const next = structuredClone(this.data)
    validateSave(next, false)
    if (!this.store || this.blocked) return Promise.resolve()
    this.status = 'Saving progress…'
    this.pending = next
    return this.flushing ??= this.flush().finally(() => { this.flushing = undefined })
  }
  private async flush() {
    while (this.pending && this.store && !this.blocked) {
      const next = this.pending
      this.pending = undefined
      next.revision = this.persistedRevision + 1
      try {
        await this.store.commit(next, this.persistedRevision, this.preserveBackup)
        this.preserveBackup = false
        this.persistedRevision = next.revision
        this.data.revision = next.revision
        this.status = 'Progress saved on this device'
      } catch (error) {
        this.blocked = error instanceof SaveConflict
        this.status = error instanceof Error && this.blocked ? error.message :
          'Save failed. Progress is session-only until a save succeeds. Export a backup.'
      }
    }
  }
  async import(raw: unknown) {
    await this.ready()
    check(!this.blocked, 'Stored data needs recovery. Export it before continuing in a new storage profile.')
    const next = migrateSave(raw)
    this.data = { ...next, revision: this.persistedRevision }
    await this.persist()
  }
  export() { return JSON.stringify(this.data) }
  recoveryExport() { return this.original === undefined ? null : JSON.stringify(this.original) }
}
