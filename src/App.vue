<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef, watch } from 'vue'
import {
  Aperture,
  Box,
  Camera,
  Check,
  ChevronDown,
  CircleAlert,
  Focus,
  FolderUp,
  Layers3,
  LoaderCircle,
  Maximize,
  Minimize,
  Orbit,
  PersonStanding,
  RotateCcw,
  ScanFace,
  Search,
  SlidersHorizontal,
  SunMedium,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import { catalog, inspectGLB, type Character } from './catalog'
import { createScene, type Viewer } from './render/scene'
import { defaults, presets, studios, type Settings, type Studio } from './render/quality'

const characters = shallowRef([...catalog])
const host = ref<HTMLDivElement>()
const input = ref<HTMLInputElement>()
const viewer = shallowRef<Viewer>()
const options = reactive<Settings>({ ...defaults })
const selected = shallowRef(catalog[0]!)
const query = ref('')
const error = ref('')
const busy = ref(true)
const triangles = ref(0)
const expanded = ref(false)
const portrait = ref(false)
const drawer = ref<'catalog' | 'lighting' | null>(null)
const matches = computed(() =>
  characters.value.filter((c) =>
    (c.name + ' ' + c.role).toLowerCase().includes(query.value.toLowerCase().trim()),
  ),
)
let sequence = 0
let importSequence = 0
let closed = false

async function choose(item: Character) {
  if (!viewer.value) return
  importSequence++
  const token = ++sequence
  error.value = ''
  busy.value = true
  drawer.value = null
  try {
    const count = await viewer.value.load(item.file ?? '/models/' + item.id + '.glb')
    if (sequence !== token || count === undefined) return
    if (item.file && !characters.value.includes(item)) {
      characters.value = [item, ...characters.value]
      query.value = ''
    }
    selected.value = item
    triangles.value = Math.round(count)
    portrait.value = false
  } catch {
    if (sequence === token)
      error.value = 'Unable to display this GLB. Check the model and its textures.'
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
      role: 'Local model',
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
function escape(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    drawer.value = null
    expanded.value = false
  }
}
watch(options, (value) => viewer.value?.configure(value))
onMounted(async () => {
  window.addEventListener('keydown', escape)
  try {
    const v = await createScene(host.value!, options, !location.search.includes('webgl'))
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
  window.removeEventListener('keydown', escape)
  closed = true
  sequence++
  viewer.value?.dispose()
})
</script>

<template>
  <div
    class="workspace"
    :class="{ expanded }"
    @dragover.prevent
    @drop.prevent="importFile($event.dataTransfer?.files[0])"
  >
    <header>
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

    <div v-if="drawer" class="scrim" @click="drawer = null"></div>
    <aside class="catalog" :class="{ visible: drawer === 'catalog' }">
      <div class="heading">
        <Layers3 />
        <h2>Characters</h2>
        <span class="count">{{ matches.length }}</span>
        <button class="mobile" @click="drawer = null" aria-label="Close catalog"><X /></button>
      </div>
      <label class="search"
        ><Search /><input
          placeholder="Search characters"
          v-model="query"
          type="search"
          aria-label="Search characters"
      /></label>
      <div class="cards">
        <button
          v-for="c in matches"
          :key="c.id"
          class="card"
          :aria-pressed="c.id === selected.id"
          @click="choose(c)"
        >
          <img v-if="!c.file" :src="'/portraits/' + c.id + '.png'" alt="" />
          <Box v-else class="placeholder" />
          <span>{{ c.name }}</span>
          <b v-if="c.id === selected.id"><Check :size="12" :stroke-width="3" /></b>
        </button>
        <p v-if="!matches.length">No matching characters.</p>
      </div>
    </aside>

    <main>
      <div class="viewport" ref="host"></div>
      <div class="name">
        <small>{{ selected.role }}</small>
        <h1>{{ selected.name }}</h1>
      </div>
      <button
        class="expand"
        @click="expanded = !expanded"
        :title="expanded ? 'Show panels' : 'Hide panels'"
        aria-label="Toggle panels"
      >
        <Minimize v-if="expanded" /><Maximize v-else />
      </button>
      <section v-if="busy" class="loading" role="status"><LoaderCircle />Loading scene</section>
      <section v-if="error" class="error" role="alert">
        <CircleAlert />{{ error
        }}<button @click="error = ''" aria-label="Dismiss error"><X /></button>
      </section>
      <nav aria-label="Camera">
        <button @click="frame()" :aria-pressed="!portrait" title="Full body" aria-label="Full body">
          <PersonStanding />
        </button>
        <button
          @click="frame(true)"
          :aria-pressed="portrait"
          title="Portrait"
          aria-label="Portrait"
        >
          <ScanFace />
        </button>
        <i />
        <button @click="viewer?.zoom(0.83)" title="Zoom in" aria-label="Zoom in"><ZoomIn /></button>
        <button @click="viewer?.zoom(1.2)" title="Zoom out" aria-label="Zoom out">
          <ZoomOut />
        </button>
        <button @click="frame()" title="Reset camera" aria-label="Reset camera"><Focus /></button>
        <i />
        <button
          @click="options.turntable = !options.turntable"
          title="Turntable"
          aria-label="Turntable"
          :aria-pressed="options.turntable"
        >
          <Orbit />
        </button>
      </nav>
      <div class="mobile mobile-bar" v-if="!expanded">
        <button @click="drawer = 'catalog'"><Layers3 />Characters</button>
        <button @click="drawer = 'lighting'"><SlidersHorizontal />Studio</button>
      </div>
    </main>

    <aside class="settings" :class="{ visible: drawer === 'lighting' }">
      <div class="heading">
        <SlidersHorizontal />
        <h2>Studio</h2>
        <button
          @click="Object.assign(options, defaults)"
          title="Reset studio"
          aria-label="Reset studio"
        >
          <RotateCcw />
        </button>
        <button class="mobile" @click="drawer = null" aria-label="Close studio"><X /></button>
      </div>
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
      </section>
      <section>
        <h3><Aperture />Rendering</h3>
        <label
          >Quality<select v-model="options.quality" aria-label="Quality">
            <option v-for="(_, key) in presets" :key="key">{{ key }}</option></select
          ><ChevronDown
        /></label>
        <label>Shadows<input type="checkbox" v-model="options.shadows" role="switch" /></label>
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
