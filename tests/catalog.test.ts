import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { catalog, inspectGLB, inventory, searchCatalog } from '../src/catalog'
import { presets } from '../src/render/quality'

function glb(payload: object) {
  const json = JSON.stringify(payload)
  const data = json.padEnd(Math.ceil(json.length / 4) * 4)
  const header = new Uint32Array([0x46546c67, 2, 20 + data.length, data.length, 0x4e4f534a])
  return new File([header, data], 'import.glb')
}
describe('catalog', () => {
  it.each(['models', 'portraits'])('does not ship local %s', (folder) => {
    expect(existsSync('public/' + folder)).toBe(false)
  })
  it('uses unique ids', () => expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length))
  it.each(catalog)('has a safe object name for $name', (c) => {
    expect(c.id).toMatch(/^(?:[a-z0-9-]+(?:\.[0-9]+)?\/)+[a-z0-9-]+$/)
    expect(c.id.split('/').slice(0, -1)).toEqual(c.source.split('/').slice(0, -1))
  })
  it('only lists published scenes, never their source models', () => {
    expect(inventory.length).toBeGreaterThan(0)
    const keys = inventory.flatMap((item) => [item.model, item.thumbnail])
    expect(new Set(keys).size).toBe(2 * catalog.length)
    for (const scene of inventory) {
      expect(scene.kind).toBe('scene')
      expect(scene.subject).toBeTruthy()
      expect(scene.id.startsWith('scenes/' + scene.subjectId + '/')).toBe(true)
      expect(scene.model).toBe(scene.id + '.glb')
      expect(scene.thumbnail).toBe(scene.id + '.png')
      expect(catalog.some((item) => item.id === scene.subjectId)).toBe(false)
    }
    expect(searchCatalog(catalog, 'heizou scenes strike').map((item) => item.name)).toEqual([
      'Heartstopper Strike',
    ])
    expect(searchCatalog(catalog, 'Margherita.zip')).toHaveLength(0)
  })
  it('rejects invalid binary headers', async () => {
    await expect(inspectGLB(new File(['junk'], 'fake.glb'))).rejects.toThrow()
    await expect(inspectGLB(new File([new Uint8Array(24)], 'fake.glb'))).rejects.toThrow()
  })
  it('rejects a truncated JSON chunk even if the outer size is consistent', async () => {
    const header = new Uint32Array([0x46546c67, 2, 24, 8, 0x4e4f534a])
    await expect(inspectGLB(new File([header, '{}  '], 'short.glb'))).rejects.toThrow('header')
  })
  it('rejects external images and buffers', async () => {
    for (const key of ['images', 'buffers']) {
      await expect(
        inspectGLB(glb({ [key]: [{ uri: 'https://example.com/data' }] })),
      ).rejects.toThrow('self-contained')
    }
  })
  it('accepts inline images', async () => {
    await expect(
      inspectGLB(glb({ images: [{ uri: 'data:image/png;base64,AAAA' }] })),
    ).resolves.toBeUndefined()
  })
  it('uses supported sample counts', () => {
    for (const preset of Object.values(presets)) expect([1, 4]).toContain(preset.msaaSamples)
  })
})
