<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, shallowRef, watch } from 'vue'
import {
  Aperture,
  Box,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FolderUp,
  Layers3,
  LayoutGrid,
  List,
  LoaderCircle,
  Maximize,
  Minimize,
  Focus,
  Orbit,
  PanelLeft,
  PanelLeftClose,
  Settings2,
  PanelRight,
  PersonStanding,
  RotateCcw,
  ScanFace,
  Search,
  SunMedium,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import ModelFolders from './ModelFolders.vue'
import { catalog, inspectGLB, locationLabel, searchCatalog, type Character } from './catalog'
import { createScene, type Viewer } from './render/scene'
import { defaults, presets, studios, type Settings, type Studio } from './render/quality'

const characters = shallowRef([...catalog])
const host = ref<HTMLDivElement>()
const input = ref<HTMLInputElement>()
const viewer = shallowRef<Viewer>()
const options = reactive<Settings>({ ...defaults })
const requestedModel = new URLSearchParams(location.search).get('model')
const selected = shallowRef(
  catalog.find((c) => c.id === requestedModel) ??
    catalog.find((c) => c.id === 'genshin-impact/v10/raidenshogun') ??
    catalog[0]!,
)
const query = ref('')
const error = ref('')
const busy = ref(true)
const triangles = ref(0)
const expanded = ref(false)
const portrait = ref(false)
const zoomPercent = ref(100)
type Panel = 'catalog' | 'lighting'
const drawer = ref<Panel | null>(null)
const compact = window.matchMedia('(max-width: 980px)')
const isCompact = ref(compact.matches)
const modal = computed(() => isCompact.value && !!drawer.value)
function changeLayout() {
  isCompact.value = compact.matches
  closeDrawer()
}
const catalogOpen = ref(true)
const storageKey = 'scene-sandbox.panels'
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  if (typeof saved?.catalog === 'boolean') catalogOpen.value = saved.catalog
} catch {
  /* Storage is optional in private windows. */
}
function focusControl(selector: string) {
  nextTick(() =>
    document.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true }),
  )
}
function toggleCatalog() {
  if (compact.matches) return setDrawer(drawer.value ? null : 'catalog')
  catalogOpen.value = !catalogOpen.value
  focusControl(catalogOpen.value ? '#catalog .close' : '#open-catalog')
  try {
    localStorage.setItem(storageKey, JSON.stringify({ catalog: catalogOpen.value }))
  } catch {
    /* Keep this session's layout. */
  }
}
function setDrawer(panel: Panel | null) {
  const previous = drawer.value
  drawer.value = panel
  focusControl(panel ? '#' + panel + ' .close' : '#open-' + previous)
}
function closeDrawer() {
  if (drawer.value) setDrawer(null)
}
const idle = ref(false)
let timer: number | undefined
function wake() {
  if (!expanded.value) return
  idle.value = false
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    idle.value = true
  }, 2600)
}
function setExpanded(active: boolean) {
  expanded.value = active
  if (active) {
    wake()
    host.value?.querySelector('canvas')?.focus({ preventScroll: true })
  } else clearTimeout(timer)
}
function syncFullscreen() {
  setExpanded(document.fullscreenElement === workspace.value)
}
const workspace = ref<HTMLElement>()
async function toggleFocus() {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
  } else if (expanded.value) {
    setExpanded(false)
  } else {
    try {
      await workspace.value!.requestFullscreen()
    } catch {
      // Keep focus mode available in embedded browsers without fullscreen.
      setExpanded(true)
    }
  }
}
const collection = ref(selected.value.collection)
const folder = ref(selected.value.folder)
const foldersOpen = ref(false)
const listView = ref(false)
const searching = computed(() => Boolean(query.value.trim()))
const matches = computed(() =>
  searching.value
    ? searchCatalog(characters.value, query.value)
    : characters.value.filter(
        (c) => c.collection === collection.value && c.folder === folder.value,
      ),
)
const cards = ref<HTMLElement>()
function openFolder(title: string, name: string) {
  collection.value = title
  folder.value = name
  foldersOpen.value = false
}
watch(query, () => {
  foldersOpen.value = false
})
watch(
  [collection, folder, query, listView],
  () => {
    if (foldersOpen.value) return
    cards.value?.scrollTo(0, 0)
    if (!searching.value)
      cards.value?.querySelector('.card[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)
let sequence = 0
let importSequence = 0
let closed = false

async function choose(item: Character) {
  if (!viewer.value) return
  const fromSearch = searching.value
  importSequence++
  const token = ++sequence
  error.value = ''
  busy.value = true
  if (modal.value) closeDrawer()
  try {
    const count = await viewer.value.load(item.file ?? '/models/' + item.id + '.glb')
    if (sequence !== token || count === undefined) return
    if (item.file && !characters.value.includes(item)) {
      characters.value = [item, ...characters.value]
      query.value = ''
    }
    if (item.file || fromSearch) openFolder(item.collection, item.folder)
    selected.value = item
    triangles.value = Math.round(count)
    if (item.file) portrait.value = false
    if (portrait.value) viewer.value.reset(true)
  } catch {
    if (sequence === token)
      error.value = item.file
        ? 'Unable to display this GLB. Check the model and its textures.'
        : 'Unable to load model from storage. Check your connection to Hinzky or import a local GLB.'
  } finally {
    if (sequence === token) busy.value = false
  }
}
async function importFile(file?: File) {
  if (!file || !viewer.value) return
  const token = ++importSequence
  if (input.value) input.value.value = ''
  try {
    await inspectGLB(file)
    if (closed || token !== importSequence) return
    await choose({
      id: crypto.randomUUID(),
      file,
      name: file.name.slice(0, -4),
      collection: 'Local imports',
      folder: '',
      source: file.name,
    })
  } catch (e) {
    if (closed || token !== importSequence) return
    error.value =
      e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'Invalid GLB model.'
  }
}
function light(name: Studio) {
  options.studio = name
  options.angle = studios[name].angle
}
function frame(close = false) {
  portrait.value = close
  viewer.value?.reset(close)
}
async function capture() {
  if (!viewer.value) return
  const a = document.createElement('a')
  a.href = await viewer.value.capture()
  a.download = selected.value.name + '-' + options.studio + '.png'
  a.click()
}
function browse(step: 1 | -1) {
  const items = matches.value
  if (busy.value || !items.length) return
  const index = items.indexOf(selected.value)
  const next =
    index < 0 ? (step === 1 ? 0 : items.length - 1) : (index + step + items.length) % items.length
  if (items[next] !== selected.value) void choose(items[next]!)
}
function keyboard(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (expanded.value) void toggleFocus()
    else closeDrawer()
    return
  }
  if (
    modal.value ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    (e.target instanceof HTMLElement &&
      e.target.matches('input, select, textarea, [contenteditable]'))
  )
    return
  if (e.key.toLowerCase() === 'f' && !e.repeat) void toggleFocus()
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && matches.value.length && !busy.value) {
    e.preventDefault()
    browse(e.key === 'ArrowRight' ? 1 : -1)
  }
}
watch(options, (value) => viewer.value?.configure(value))
watch(
  [selected, catalogOpen, expanded, drawer],
  () => {
    if (!expanded.value && (catalogOpen.value || drawer.value === 'catalog')) {
      workspace.value
        ?.querySelector('.card[aria-pressed="true"]')
        ?.scrollIntoView({ block: 'nearest' })
    }
  },
  { flush: 'post' },
)
onMounted(async () => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('keydown', keyboard)
  compact.addEventListener('change', changeLayout)
  try {
    const v = await createScene(
      host.value!,
      options,
      !location.search.includes('webgl'),
      (percent) => {
        zoomPercent.value = percent
      },
    )
    if (closed) return v.dispose()
    viewer.value = v
    await choose(selected.value)
  } catch (e) {
    console.error(e)
    busy.value = false
    error.value = 'Renderer unavailable. Enable browser hardware acceleration and reload.'
  }
})
onUnmounted(() => {
  clearTimeout(timer)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('keydown', keyboard)
  compact.removeEventListener('change', changeLayout)
  closed = true
  sequence++
  viewer.value?.dispose()
})
</script>

<template>
  <div
    class="workspace"
    ref="workspace"
    :class="{ expanded, 'no-catalog': !catalogOpen }"
    @dragover.prevent
    @drop.prevent="importFile($event.dataTransfer?.files[0])"
  >
    <header :inert="modal">
      <div class="brand"><Box :size="25" :stroke-width="2.2" /> Scene Sandbox</div>
      <div class="backend" v-if="viewer"><i />{{ viewer.backend }}</div>
      <input hidden ref="input" type="file" accept=".glb" @change="importFile(input?.files?.[0])" />
      <button class="action" :disabled="!viewer" @click="input?.click()" aria-label="Import GLB">
        <FolderUp /> <span>Import GLB</span>
      </button>
      <button
        class="action primary"
        :disabled="busy || !triangles"
        @click="capture"
        aria-label="Capture PNG"
      >
        <Camera /> <span>Capture</span>
      </button>
    </header>

    <div v-if="modal" class="scrim" @click="closeDrawer"></div>
    <aside
      id="catalog"
      aria-label="Catalog"
      class="catalog"
      :class="{ visible: drawer === 'catalog' }"
    >
      <div class="heading">
        <Layers3 />
        <h2>Catalog</h2>
        <span class="count">{{ searching ? matches.length : characters.length }}</span>
        <button
          class="close"
          @click="toggleCatalog"
          title="Hide catalog"
          aria-label="Hide catalog"
          aria-controls="catalog"
          aria-expanded="true"
        >
          <X v-if="drawer === 'catalog'" /><PanelLeftClose v-else />
        </button>
      </div>
      <label class="search"
        ><Search /><input
          placeholder="Search all folders"
          v-model="query"
          type="search"
          aria-label="Search catalog"
      /></label>
      <ModelFolders
        v-if="!searching"
        v-model:open="foldersOpen"
        :items="characters"
        :collection="collection"
        :folder="folder"
        @navigate="openFolder"
      />
      <div v-show="!foldersOpen" class="file-tools">
        <button v-if="searching" @click="query = ''"><ChevronLeft />Clear</button>
        <span v-else>{{ matches.length }} {{ matches.length === 1 ? 'model' : 'models' }}</span>
        <div role="group" aria-label="File layout">
          <button
            title="Grid view"
            aria-label="Grid view"
            :aria-pressed="!listView"
            @click="listView = false"
          >
            <LayoutGrid />
          </button>
          <button
            title="File list"
            aria-label="File list"
            :aria-pressed="listView"
            @click="listView = true"
          >
            <List />
          </button>
        </div>
      </div>
      <div v-show="!foldersOpen" class="cards" ref="cards" :class="{ compact: listView }">
        <button
          v-for="c in matches"
          :key="c.id"
          :title="c.source"
          class="card"
          :aria-pressed="c.id === selected.id"
          @click="choose(c)"
        >
          <img
            v-if="!c.file && !listView"
            loading="lazy"
            decoding="async"
            :src="'/portraits/' + c.id + '.png'"
            alt=""
          />
          <Box v-else class="placeholder" />
          <span>{{ listView ? c.source.split('/').pop() : c.name }}</span>
          <small v-if="searching">{{ locationLabel(c) }}</small>
          <small v-else-if="c.subject">{{ c.subject }}</small>
          <b v-if="c.id === selected.id"><Check :size="12" :stroke-width="3" /></b>
        </button>
        <p v-if="!matches.length">No matching results.</p>
      </div>
    </aside>

    <main :inert="modal" @pointermove="wake" @pointerdown="wake">
      <div class="viewport" ref="host"></div>
      <div class="name">
        <small>{{ locationLabel(selected) }}</small>
        <h1>{{ selected.name }}</h1>
      </div>
      <button
        class="panel-launcher"
        id="open-catalog"
        aria-label="Catalog"
        title="Show catalog"
        aria-controls="catalog"
        :aria-expanded="drawer === 'catalog'"
        @click="toggleCatalog"
      >
        <PanelLeft /><span>Catalog</span>
      </button>
      <template v-if="matches.length > 1">
        <button
          class="browse previous"
          aria-label="Previous character"
          aria-keyshortcuts="ArrowLeft"
          title="Previous character (←)"
          @click="browse(-1)"
          :disabled="busy"
        >
          <ChevronLeft />
        </button>
        <button
          class="browse next"
          aria-label="Next character"
          aria-keyshortcuts="ArrowRight"
          title="Next character (→)"
          @click="browse(1)"
          :disabled="busy"
        >
          <ChevronRight />
        </button>
      </template>
      <section v-if="busy" class="loading" role="status"><LoaderCircle />Loading scene</section>
      <section v-if="error" class="error" role="alert">
        <CircleAlert />{{ error
        }}<button @click="error = ''" aria-label="Dismiss error"><X /></button>
      </section>
      <button
        v-if="!expanded && drawer !== 'lighting'"
        class="panel-launcher"
        id="open-lighting"
        aria-label="Studio"
        aria-controls="lighting"
        aria-expanded="false"
        title="Open studio"
        @click="setDrawer('lighting')"
      >
        <span>Studio</span><PanelRight />
      </button>
      <button
        class="fullscreen"
        :class="{ idle: expanded && idle }"
        aria-keyshortcuts="F"
        @click="toggleFocus"
        :aria-label="expanded ? 'Exit fullscreen (Esc)' : 'Fullscreen (F)'"
      >
        <Minimize v-if="expanded" /><Maximize v-else />
      </button>
      <nav class="control-bar" :class="{ idle: expanded && idle }" aria-label="Camera controls">
        <button @click="frame()" :aria-pressed="!portrait" aria-label="Full body">
          <PersonStanding />
        </button>
        <button @click="frame(true)" :aria-pressed="portrait" aria-label="Portrait">
          <ScanFace />
        </button>
        <i />
        <button
          class="zoom"
          @click="viewer?.zoom(1 / 1.2)"
          aria-label="Zoom in"
          :aria-description="zoomPercent + '%'"
        >
          <ZoomIn />
        </button>
        <button
          class="zoom"
          @click="viewer?.zoom(1.2)"
          aria-label="Zoom out"
          :aria-description="zoomPercent + '%'"
        >
          <ZoomOut />
        </button>
        <button @click="frame(portrait)" aria-label="Reset camera"><Focus /></button>
        <i />
        <button
          @click="options.turntable = !options.turntable"
          aria-label="Turntable"
          :aria-pressed="options.turntable"
        >
          <Orbit />
        </button>
      </nav>
    </main>

    <aside
      id="lighting"
      aria-label="Studio"
      class="settings"
      :class="{ visible: !expanded && drawer === 'lighting' }"
    >
      <div class="heading">
        <Settings2 />
        <h2>Studio</h2>
        <button
          @click="Object.assign(options, defaults)"
          title="Reset studio"
          aria-label="Reset studio"
        >
          <RotateCcw />
        </button>
        <button class="close" @click="closeDrawer" title="Close studio" aria-label="Close studio">
          <X />
        </button>
      </div>
      <section>
        <h3><Aperture />Quality</h3>
        <div class="quality" role="group" aria-label="Quality">
          <button
            v-for="(_, key) in presets"
            :key="key"
            @click="options.quality = key"
            :aria-pressed="options.quality === key"
          >
            {{ key }}
          </button>
        </div>
      </section>
      <section>
        <h3><SunMedium />Lighting</h3>
        <div class="swatches">
          <button
            v-for="(_, key) in studios"
            :key="key"
            @click="light(key)"
            :aria-pressed="options.studio === key"
          >
            <i :class="key"></i>{{ key }}
          </button>
        </div>
        <label
          v-for="r in [
            ['exposure', 'Exposure', 0.2, 2, 0.01],
            ['envIntensity', 'Environment', 0, 2, 0.01],
            ['angle', 'Light angle', -180, 180, 1],
          ] as const"
          :key="r[0]"
          >{{ r[1] }}
          <output>{{ r[0] === 'angle' ? options.angle + '°' : options[r[0]].toFixed(2) }}</output>
          <input
            type="range"
            :aria-label="r[1]"
            v-model.number="options[r[0]]"
            :min="r[2]"
            :max="r[3]"
            :step="r[4]"
            :style="{ '--progress': (100 * (options[r[0]] - r[2])) / (r[3] - r[2]) + '%' }"
          />
        </label>
        <label>Shadows<input type="checkbox" v-model="options.shadows" role="switch" /></label>
      </section>
      <section>
        <h3><Camera />Camera</h3>
        <label
          >Field of view<output>{{ options.fov }}°</output>
          <input
            type="range"
            min="18"
            max="60"
            aria-label="Field of view"
            v-model.number="options.fov"
            :style="{ '--progress': (100 * (options.fov - 18)) / 42 + '%' }"
          />
        </label>
        <label
          >Auto-rotate<input type="checkbox" v-model="options.turntable" role="switch"
        /></label>
      </section>
      <div class="details">
        <Box />{{ triangles.toLocaleString('en-US') }}
        {{ triangles === 1 ? 'triangle' : 'triangles' }}
      </div>
    </aside>
  </div>
</template>
