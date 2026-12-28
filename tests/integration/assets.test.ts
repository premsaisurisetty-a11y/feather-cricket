import {afterEach, expect, it, vi} from 'vitest'
import ground from '../../public/arena.json'
import { AssetManager } from '../../src/engine/assets'

afterEach(() => vi.unstubAllGlobals())

it('shares one request and releases the entry exactly once per handle', async () => {
  const request = vi.fn(async () => Response.json(ground))
  vi.stubGlobal('fetch',request)
  const assets = new AssetManager()
  const signal = new AbortController().signal
  const [a,b] = await Promise.all([assets.acquire('feather-arena',signal),assets.acquire('feather-arena',signal)])
  expect(request).toHaveBeenCalledTimes(1)
  a.release()
  a.release()
  expect(assets.size).toBe(1)
  b.release()
  expect(assets.size).toBe(0)
})

it('discards a stale consumer without cancelling another load', async () => {
  const pending = Promise.withResolvers<Response>()
  vi.stubGlobal('fetch',() => pending.promise)
  const assets = new AssetManager()
  const first = new AbortController()
  const stale = assets.acquire('feather-arena',first.signal)
  const next = assets.acquire('feather-arena',new AbortController().signal)
  first.abort()
  pending.resolve(Response.json(ground))
  await expect(stale).rejects.toMatchObject({name:'AbortError'})
  const handle = await next
  expect(handle.ground).toEqual(ground)
  handle.release()
  expect(assets.size).toBe(0)
})

it('evicts a failed response and retries', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(Response.json(ground)))
  const assets = new AssetManager()
  const signal = new AbortController().signal
  await expect(assets.acquire('feather-arena',signal)).rejects.toThrow()
  expect(assets.size).toBe(0)
  const handle = await assets.acquire('feather-arena',signal)
  handle.release()
  expect(assets.size).toBe(0)
})
