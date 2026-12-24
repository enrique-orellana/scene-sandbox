import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// glTF allows triangles defined by successive vertices without an index buffer.
function triangleGLB() {
  const positions = Buffer.from(new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]).buffer)
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ byteLength: positions.length }],
    bufferViews: [{ buffer: 0, byteLength: positions.length }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: 'VEC3',
        min: [-1, 0, 0],
        max: [1, 1, 0],
      },
    ],
  })
  const data = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4))
  const header = Buffer.from(
    new Uint32Array([0x46546c67, 2, 28 + data.length + positions.length, data.length, 0x4e4f534a])
      .buffer,
  )
  const binary = Buffer.from(new Uint32Array([positions.length, 0x004e4942]).buffer)
  return Buffer.concat([header, data, binary, positions])
}

const server = await preview({ preview: { host: '127.0.0.1', port: 4192 } })
const url = server.resolvedUrls.local[0]
const executablePath =
  process.env.BRAVE_PATH ?? 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
let browser
try {
  browser = await chromium.launch({ executablePath })
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1366, height: 840 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GPUValidationError|invalid hierarchy/i.test(m.text()))
      errors.push(m.text())
  })
  const loaded = async () => {
    await page.locator('.loading').waitFor({ state: 'hidden' })
    if (await page.locator('.error').count())
      throw new Error(errors.join('\n') + ' ' + (await page.locator('.error').innerText()))
    await page
      .locator('.details')
      .filter({ hasText: /[1-9]/ })
      .waitFor({ state: 'attached', timeout: 10000 })
  }
  await page.goto(url)
  await loaded()
  console.log('Initial renderer', await page.locator('.backend').innerText())
  const canvas = await page.locator('canvas').elementHandle()
  await page.locator('.search input').fill('elf')
  await page.locator('.card').first().click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'Nyx')
  assert.ok(await canvas.evaluate((c) => c.isConnected))
  await page.locator('.search input').fill('')
  await page.getByText('Arctic', { exact: true }).click()
  await page.getByLabel('Quality').selectOption('Medium')
  await page.locator('button[title="Portrait"]').click()
  await page.getByRole('switch', { name: 'Shadows' }).click()
  await page.getByRole('button', { name: 'Turntable' }).click()
  await page.getByRole('button', { name: 'Reset studio' }).click()
  await page.getByRole('button', { name: 'Reset camera' }).click()
  const modelCount = await page.locator('.card').count()
  await page.locator('[type=file]').setInputFiles({
    name: 'invalid.glb',
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from('bad'),
  })
  await page.locator('[role=alert]').waitFor()
  assert.equal(await page.locator('h1').innerText(), 'Nyx')
  assert.equal(await page.locator('.card').count(), modelCount)
  assert.ok(await canvas.evaluate((c) => c.isConnected))
  await page.locator('[type=file]').setInputFiles('public/models/female-samurai-warrior.glb')
  await page.locator('h1').filter({ hasText: 'female-samurai-warrior' }).waitFor()
  await loaded()
  assert.equal(await page.locator('.card').count(), modelCount + 1)
  const download = page.waitForEvent('download')
  await page.getByLabel('Capture PNG').click()
  const file = await download
  assert.ok(statSync(await file.path()).size > 65000, 'Blank capture')
  await page.locator('[type=file]').setInputFiles({
    name: 'triangle.glb',
    mimeType: 'model/gltf-binary',
    buffer: triangleGLB(),
  })
  await page.getByRole('heading', { name: 'triangle', exact: true }).waitFor({ timeout: 5000 })
  assert.equal(await page.locator('.details').innerText(), '1 triangle')
  assert.ok(await page.getByLabel('Capture PNG').isEnabled())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Characters', exact: true }).click()
  await page.locator('.card').last().click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'Galen')
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => null } }),
  )
  await page.goto(url + '?fallback-test')
  await loaded()
  assert.match(await page.locator('.backend').innerText(), /WebGL/)
  assert.equal(await page.locator('canvas').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Brave OK · catalog, imports, lighting, capture, mobile layout and adapter fallback')
} finally {
  await browser?.close()
  await server.close()
}
