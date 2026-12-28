export interface Ground {
  version: 1
  id: 'feather-arena'
  name: string
  radius: number
  sectors: number
  grass: string[]
  seats: string[]
}

function palette(value: unknown, count: number) {
  return Array.isArray(value) && value.length === count &&
    value.every(color => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color))
}

export function validateGround(value: unknown): Ground {
  if (!value || typeof value !== 'object') throw Error('Missing stadium data')
  const ground = value as Ground
  if (ground.version !== 1 || ground.id !== 'feather-arena' ||
      typeof ground.name !== 'string' || !ground.name.trim() ||
      !Number.isInteger(ground.radius) || ground.radius < 40 || ground.radius > 75 ||
      !Number.isInteger(ground.sectors) || ground.sectors < 24 || ground.sectors > 48 ||
      !palette(ground.grass, 2) || !palette(ground.seats, 5)) {
    throw Error('Invalid stadium data')
  }
  return ground
}

export class AssetManager {
  private readonly entries = new Map<string, { data: Promise<Ground>, refs: number, controller: AbortController }>()

  async acquire(id: Ground['id'], signal: AbortSignal) {
    signal.throwIfAborted()
    let entry = this.entries.get(id)
    if (!entry) {
      const controller = new AbortController()
      const data = fetch(import.meta.env.BASE_URL + 'arena.json', { signal: controller.signal })
        .then(response => {
          if (!response.ok) throw Error('Stadium download failed')
          return response.json()
        }).then(validateGround)
      entry = { data, refs: 0, controller }
      this.entries.set(id, entry)
    }
    entry.refs++
    let released = false
    const release = () => {
      if (released) return
      released = true
      signal.removeEventListener('abort', release)
      if (--entry.refs === 0) {
        entry.controller.abort()
        this.entries.delete(id)
      }
    }
    signal.addEventListener('abort', release, { once: true })
    try {
      const ground = await entry.data
      signal.throwIfAborted()
      return { ground, release }
    } catch (error) {
      release()
      throw error
    }
  }

  get size() { return this.entries.size }
}
