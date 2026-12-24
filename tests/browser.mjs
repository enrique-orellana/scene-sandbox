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
  const scene = 'scenes/genshin-impact/v20/shikanoinheizou-rar/heartstopper-strike'
  const asset = '/models/' + scene + '.glb'
  const redirect = await fetch(new URL(asset, url), { redirect: 'manual' })
  assert.equal(redirect.status, 307)
  const target = new URL(redirect.headers.get('location'))
  assert.equal(target.protocol, 'https:')
  assert.equal(target.pathname, '/scene-catalog/' + scene + '.glb')
  const request = page.waitForResponse((r) =>
    r.url().startsWith(target.origin + target.pathname + '?'),
  )
  await page.goto(url)
  await loaded()
  const model = await request
  assert.equal(model.status(), 200)
  assert.equal(await page.locator('h1').innerText(), 'Heartstopper Strike')
  assert.equal(await page.locator('.card').count(), 1)
  await page.goto(url + '?model=wuthering-waves/npc/margherita')
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'Heartstopper Strike')
  console.log('Initial renderer', await page.locator('.backend').innerText())
  const button = (name) => page.getByRole('button', { name, exact: true })
  const layout = async (catalog, studio) => {
    assert.equal(await page.locator('#catalog').isVisible(), catalog)
    assert.equal(await page.locator('#lighting').isVisible(), studio)
  }
  await layout(true, false)
  assert.equal(await page.locator('header [aria-controls]').count(), 0)
  const checkDock = async () => {
    const dock = await page.locator('.control-bar').boundingBox()
    const view = await page.locator('main').boundingBox()
    assert.ok(Math.abs(dock.x + dock.width / 2 - (view.x + view.width / 2)) < 1)
    assert.ok(dock.y + dock.height < view.y + view.height)
    for (const edge of await page.locator('.panel-launcher:visible').all()) {
      const box = await edge.boundingBox()
      assert.ok(box.x + box.width < dock.x || box.x > dock.x + dock.width)
    }
  }
  await checkDock()
  assert.equal(await button('Full body').getAttribute('aria-pressed'), 'true')
  await button('Portrait').click()
  assert.equal(await button('Portrait').getAttribute('aria-pressed'), 'true')
  const zoomAt = (value) =>
    page
      .locator('.zoom[aria-description="' + value + '%"]')
      .first()
      .waitFor({ timeout: 3000 })
  assert.equal(await page.locator('.control-bar button').count(), 6)
  assert.equal((await page.locator('.control-bar').innerText()).trim(), '')
  await button('Zoom in').click()
  await zoomAt(120)
  await button('Zoom out').click()
  await zoomAt(100)
  await page.mouse.move(770, 370)
  await page.mouse.wheel(0, -90)
  await page.locator('.zoom:not([aria-description="100%"])').first().waitFor({ timeout: 3000 })
  await button('Reset camera').click()
  await zoomAt(100)
  await button('Hide catalog').click()
  await layout(false, false)
  await checkDock()
  assert.equal((await page.locator('main').boundingBox()).width, 1366)
  await button('Studio').click()
  await layout(false, true)
  await checkDock()
  await page.mouse.click(170, 270)
  await layout(false, true)
  await button('Close studio').click()
  await layout(false, false)
  await page.reload()
  await loaded()
  await layout(false, false)
  assert.equal(await button('Full body').getAttribute('aria-pressed'), 'true')
  // A damaged saved layout must not prevent startup or future layout changes.
  await page.evaluate(() => localStorage.setItem('scene-sandbox.panels', '{'))
  await page.reload()
  await loaded()
  await layout(true, false)
  await button('Hide catalog').click()
  await layout(false, false)
  const canvas = await page.locator('canvas').elementHandle()
  const initial = await page.locator('h1').textContent()
  await button('Fullscreen (F)').click()
  await page.locator('.expanded').waitFor()
  await layout(false, false)
  assert.equal(await page.locator('#open-lighting').isVisible(), false)
  await page.keyboard.press('ArrowRight')
  await loaded()
  assert.equal(await page.locator('h1').textContent(), initial)
  await page.keyboard.press('Escape')
  await page.locator('.expanded').waitFor({ state: 'detached' })
  await layout(false, false)
  assert.equal(await button('Previous character').count(), 0)
  assert.equal(await page.locator('h1').textContent(), initial)
  await button('Catalog').click()
  await button('Studio').click()
  await layout(true, true)
  await checkDock()
  assert.equal(
    (await page.locator('main').boundingBox()).width +
      (await page.locator('#catalog').boundingBox()).width,
    1046,
  )
  await page.keyboard.press('f')
  await page.locator('.expanded').waitFor()
  await layout(false, false)
  await page.keyboard.press('f')
  await page.locator('.expanded').waitFor({ state: 'detached' })
  await layout(true, true)
  await button('Close studio').click()
  await layout(true, false)
  await page.locator('.search input').press('f')
  await layout(true, false)
  await button('Clear').click()
  const path = button('Browse folders')
  const goTo = async (title, subfolder) => {
    await path.click()
    await button(title).click()
    if (subfolder)
      await page
        .getByRole('group', { name: title + ' folders', exact: true })
        .getByRole('button', { name: subfolder, exact: true })
        .click()
    assert.equal(await path.getAttribute('aria-expanded'), 'false')
    assert.ok((await path.innerText()).includes(title))
  }
  assert.match(await path.innerText(), /Scenes\s*Genshin Impact/)
  await path.click()
  await button('Scenes').click()
  assert.equal(await button('Genshin Impact').getAttribute('aria-current'), 'location')
  assert.equal(await button('Wuthering Waves').count(), 1)
  await page.keyboard.press('Escape')
  assert.equal(await path.getAttribute('aria-expanded'), 'false')
  await button('File list').click()
  assert.match(await page.locator('.card').innerText(), /Heartstopper Strike\.glb/)
  assert.equal(await page.locator('.card img').count(), 0)
  await button('Grid view').click()
  await goTo('Scenes', 'Wuthering Waves')
  const afterHours = page.locator('.card').filter({ hasText: 'After Hours' })
  assert.match(await afterHours.innerText(), /Margherita/)
  await afterHours.click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'After Hours')
  await page.locator('.search input').fill('Margherita')
  assert.equal(await afterHours.count(), 1)
  await page.locator('.search input').fill('Margherita.zip')
  assert.equal(await page.locator('.card').count(), 0)
  await page.locator('.search input').fill('Heizou')
  assert.equal(await page.locator('.card').count(), 1)
  const sceneCard = page.locator('.card').filter({ hasText: 'Heartstopper Strike' })
  assert.match(await sceneCard.innerText(), /Shikanoin Heizou/)
  await sceneCard.click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'Heartstopper Strike')
  assert.ok(await canvas.evaluate((c) => c.isConnected))
  await button('Clear').click()
  assert.match(await path.innerText(), /Scenes\s*Genshin Impact/)
  assert.equal(await page.locator('.card[aria-pressed=true]').count(), 1)
  await button('Studio').click()
  await page.getByText('Arctic', { exact: true }).click()
  await button('Medium').click()
  assert.equal(await button('Medium').getAttribute('aria-pressed'), 'true')
  const fov = page.getByRole('slider', { name: 'Field of view' })
  await fov.press('ArrowRight')
  assert.equal(await fov.inputValue(), '29')
  assert.equal(await page.locator('h1').innerText(), initial)
  await page.getByRole('switch', { name: 'Shadows' }).click()
  await page.getByRole('button', { name: 'Reset studio' }).click()
  assert.equal(await fov.inputValue(), '28')
  await button('Close studio').click()
  await button('Full body').click()
  assert.equal(await button('Full body').getAttribute('aria-pressed'), 'true')
  await zoomAt(100)
  await button('Portrait').click()
  const rotate = button('Turntable')
  await rotate.click()
  assert.equal(await rotate.getAttribute('aria-pressed'), 'true')
  await rotate.click()
  assert.equal(await rotate.getAttribute('aria-pressed'), 'false')
  await page.getByRole('button', { name: 'Reset camera' }).click()
  const download = page.waitForEvent('download')
  await page.getByLabel('Capture PNG').click()
  const file = await download
  assert.ok(statSync(await file.path()).size > 65000, 'Blank capture')
  const modelCount = await page.locator('.card').count()
  await page.locator('[type=file]').setInputFiles({
    name: 'invalid.glb',
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from('bad'),
  })
  await page.locator('[role=alert]').waitFor()
  assert.equal(await page.locator('h1').innerText(), initial)
  assert.equal(await page.locator('.card').count(), modelCount)
  assert.ok(await canvas.evaluate((c) => c.isConnected))
  await page.locator('[type=file]').setInputFiles({
    name: 'imported-figure.glb',
    mimeType: 'model/gltf-binary',
    buffer: triangleGLB(),
  })
  await page.locator('h1').filter({ hasText: 'imported-figure' }).waitFor()
  await loaded()
  assert.equal(await path.innerText(), 'Local imports')
  assert.equal(await page.locator('.card').count(), 1)
  await page.locator('[type=file]').setInputFiles({
    name: 'triangle.glb',
    mimeType: 'model/gltf-binary',
    buffer: triangleGLB(),
  })
  await page.getByRole('heading', { name: 'triangle', exact: true }).waitFor({ timeout: 5000 })
  assert.equal((await page.locator('.details').textContent()).trim(), '1 triangle')
  assert.ok(await page.getByLabel('Capture PNG').isEnabled())
  await page.locator('canvas').focus()
  await page.keyboard.press('ArrowRight')
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'imported-figure')
  await button('Previous character').click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), 'triangle')
  for (const width of [820, 620, 410, 380, 320, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await checkDock()
  }
  await layout(false, false)
  await button('Studio').click()
  await layout(false, true)
  const preview = await page.locator('canvas').boundingBox()
  assert.ok(preview.height > 300)
  assert.ok(preview.y + preview.height <= (await page.locator('#lighting').boundingBox()).y + 1)
  await page.keyboard.press('Escape')
  await layout(false, false)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'open-lighting')
  await page.getByRole('button', { name: 'Catalog', exact: true }).click()
  await goTo('Scenes', 'Genshin Impact')
  await page.locator('.card').last().click()
  await loaded()
  assert.equal(await page.locator('h1').innerText(), initial)
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => null } }),
  )
  await page.goto(url + '?fallback-test')
  await loaded()
  assert.match(await page.locator('.backend').innerText(), /WebGL/)
  assert.equal(await page.locator('canvas').count(), 1)
  assert.deepEqual(errors, [])
  console.log(
    'Brave OK · panels, focus, browsing, imports, lighting, capture, mobile and adapter fallback',
  )
} finally {
  await browser?.close()
  await server.close()
}
