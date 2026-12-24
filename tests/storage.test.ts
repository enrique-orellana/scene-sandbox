import { createServer } from 'node:http'
import { once } from 'node:events'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { storage } from '../server/storage'
import { catalog, inventory } from '../src/catalog'

const config = {
  S3_BUCKET: 'viewer',
  S3_ENDPOINT: 'https://files.example.test',
  S3_REGION: 'us-east-1',
  S3_ACCESS_KEY: 'test-access',
  S3_SECRET_KEY: 'test-only-not-real',
  S3_FORCE_PATH_STYLE: 'true',
}

function fixture(env: Record<string, string>) {
  const handler = storage(env)
  const server = createServer((req, res) => handler(req, res, () => res.writeHead(404).end()))
  let base: string
  beforeAll(async () => {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('Expected TCP')
    base = 'http://127.0.0.1:' + address.port
  })
  afterAll(() => {
    server.close()
  })
  return (path: string, init?: RequestInit) => fetch(base + path, { ...init, redirect: 'manual' })
}

const asset = '/models/' + catalog[0]!.id + '.glb'
describe('private object redirects', () => {
  const request = fixture(config)
  it.each(
    inventory.flatMap((item) => [
      [`/models/${item.id}.glb`, item.model],
      [`/portraits/${item.id}.png`, item.thumbnail],
    ]),
  )('signs only short-lived reads for %s', async (path, key) => {
    const response = await request(path)
    expect(response.status).toBe(307)
    expect(response.headers.get('cache-control')).toContain('no-store')
    const location = new URL(response.headers.get('location')!)
    expect(location.origin).toBe(config.S3_ENDPOINT)
    expect(location.pathname).toBe('/viewer/' + key)
    expect(location.searchParams.get('X-Amz-Expires')).toBe('300')
    expect(location.searchParams.has('X-Amz-Signature')).toBe(true)
    expect(location.href).not.toContain(config.S3_SECRET_KEY)
  })
  it.each([
    '/models/unlisted.glb',
    '/models/catalog.json',
    '/models/wuthering-waves/npc/margherita.glb',
    '/portraits/wuthering-waves/npc/margherita.png',
    '/models/scenes/wuthering-waves/npc/margherita/after-hours.blend',
    '/models/genshin-impact/v10/raidenshogun.glb',
    '/portraits/genshin-impact/v20/shikanoinheizou-rar.png',
    '/models/genshin-impact/v20/shikanoinheizou-rar.glb',
    '/models/base/base-glb.glb',
    '/models/characters/genshin-impact/v10/raidenshogun.glb',
    '/portraits/scenes/genshin-impact/v20/shikanoinheizou-rar/heartstopper-strike.glb',
    '/models/scenes/genshin-impact/v20/shikanoinheizou-rar/heartstopper-strike.blend',
    '/models/scenes/genshin-impact/v20/shikanoinheizou-rar/unlisted.glb',
    '/models/black-armored-knight.glb',
    '/portraits/female-samurai-warrior.png',
    '/models/zzz/1.0/hoshimimiyabi.glb',
    '/models/zzz/1.4/HoshimiMiyabi.zip',
    '/models/%2fprivate.glb',
    asset + '?bucket=3dfiles',
    '/portraits/unknown.png',
    '/models/../3dfiles/a.zip',
  ])('does not sign %s', async (path) => {
    const response = await request(path)
    expect(response.status).toBe(404)
    expect(response.headers.has('location')).toBe(false)
  })
  it('refuses writes', async () => {
    const response = await request(asset, { method: 'PUT' })
    expect(response.status).toBe(404)
    expect(response.headers.has('location')).toBe(false)
  })
  it('rejects requests from unrelated browser origins', async () => {
    const response = await request(asset, { headers: { 'Sec-Fetch-Site': 'cross-site' } })
    expect(response.status).toBe(403)
    expect(response.headers.has('location')).toBe(false)
  })
  it('refuses foreign Origin even without fetch metadata', async () => {
    const response = await request(asset, { headers: { Origin: 'https://example.test' } })
    expect(response.status).toBe(403)
    expect(response.headers.has('location')).toBe(false)
  })
})
describe('missing credentials', () => {
  const request = fixture({})
  it('returns an error without a signed URL', async () => {
    const response = await request(asset)
    expect(response.status).toBe(503)
    expect(response.headers.has('location')).toBe(false)
  })
})
