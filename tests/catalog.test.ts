import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { catalog, inspectGLB } from '../src/catalog'
import { presets } from '../src/render/quality'

function glb(payload: object) {
  const json = JSON.stringify(payload)
  const data = json.padEnd(Math.ceil(json.length / 4) * 4)
  const header = new Uint32Array([0x46546c67, 2, 20 + data.length, data.length, 0x4e4f534a])
  return new File([header, data], 'import.glb')
}
describe('catalog', () => {
  it.each([
    ['models', '.glb'],
    ['portraits', '.png'],
  ])('ships no unlisted assets in %s', (folder, extension) => {
    const files = readdirSync('public/' + folder).filter((name) => name.endsWith(extension))
    expect(files.sort()).toEqual(catalog.map(({ id }) => id + extension).sort())
  })
  it('uses unique ids', () => expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length))
  it.each(catalog)('has valid bundled assets for $name', async (c) => {
    const file = new File([readFileSync('public/models/' + c.id + '.glb')], c.id + '.glb')
    await inspectGLB(file)
    expect(statSync('public/portraits/' + c.id + '.png').size).toBeGreaterThan(1000)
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
