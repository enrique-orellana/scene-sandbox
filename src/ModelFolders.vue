<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ChevronDown, ChevronRight, Folder, FolderOpen, Check } from 'lucide-vue-next'
import type { Character } from './catalog'

const props = defineProps<{ items: Character[]; collection: string; folder: string }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ navigate: [collection: string, folder: string] }>()
const toggle = ref<HTMLButtonElement>()
const expanded = ref('')
const tree = computed(() => {
  const groups = new Map<string, { count: number; children: Map<string, number> }>()
  for (const { collection, folder } of props.items) {
    const group = groups.get(collection) ?? { count: 0, children: new Map<string, number>() }
    group.count++
    if (folder) group.children.set(folder, (group.children.get(folder) ?? 0) + 1)
    groups.set(collection, group)
  }
  return groups
})
function navigate(title: string, name: string) {
  emit('navigate', title, name)
  nextTick(() => toggle.value?.focus({ preventScroll: true }))
}
function toggleTree() {
  open.value = !open.value
  expanded.value = ''
  toggle.value?.focus({ preventScroll: true })
}
function dismiss(event: KeyboardEvent) {
  if (!open.value) return
  event.stopPropagation()
  toggleTree()
}
function toggleCollection(title: string, nested: boolean) {
  if (!nested) return navigate(title, '')
  expanded.value = expanded.value === title ? '' : title
}
</script>

<template>
  <div class="explorer" :class="{ open }" @keydown.esc="dismiss">
    <button
      ref="toggle"
      class="path"
      aria-label="Browse folders"
      :aria-expanded="open"
      @click="toggleTree"
    >
      <FolderOpen />
      <span>{{ collection }}<small v-if="folder">{{ folder }}</small></span>
      <ChevronDown :class="{ up: open }" />
    </button>
    <div v-if="open" class="tree" role="group" aria-label="Folders">
      <div v-for="[title, group] in tree" :key="title">
        <button
          class="branch"
          :aria-label="title"
          :aria-expanded="group.children.size ? expanded === title : undefined"
          :class="{ active: title === collection }"
          @click="toggleCollection(title, group.children.size > 0)"
        >
          <ChevronDown v-if="expanded === title" /><ChevronRight v-else-if="group.children.size" />
          <Folder v-else />
          {{ title }} <small>{{ group.count }}</small>
        </button>
        <div
          v-if="expanded === title"
          class="children"
          role="group"
          :aria-label="title + ' folders'"
        >
          <button
            v-for="[name, count] in group.children"
            :key="name"
            :aria-label="name"
            :aria-current="title === collection && name === folder ? 'location' : undefined"
            @click="navigate(title, name)"
          >
            <Folder /> {{ name }} <small>{{ count }}</small>
            <Check v-if="title === collection && name === folder" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.explorer {
  margin-top: 12px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}
.explorer.open {
  flex-shrink: 1;
}
button {
  justify-content: flex-start;
  width: 100%;
  border-radius: 8px;
  padding: 0 9px;
  font-size: 13px;
  text-align: left;
  min-height: 38px;
}
.path {
  flex: none;
  min-height: 46px;
  background: #27282f;
  border: 1px solid #393a42;
  font-weight: 550;
  padding: 8px 10px;
}
.path span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.path small {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  font-weight: 450;
}
.path svg:first-child {
  color: var(--accent);
}
.path svg:last-child {
  margin-left: auto;
  color: var(--muted);
}
.up {
  transform: rotate(180deg);
}
.tree {
  overflow: auto;
  scrollbar-width: thin;
  margin: 8px -12px 0 -3px;
  padding: 3px 10px 12px 3px;
}
svg {
  width: 16px;
  height: 16px;
}
.branch {
  font-weight: 550;
}
.tree svg,
small {
  color: var(--muted);
}
.tree small {
  margin-left: auto;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.children {
  border-left: 1px solid #393a42;
  margin: 1px 0 5px 16px;
  padding-left: 6px;
}
.children button {
  min-height: 34px;
  color: #d4d4de;
}
button:hover {
  background: #32333a;
}
.active,
.tree [aria-current],
[aria-current] svg {
  color: var(--accent);
}
.tree [aria-current] {
  background: #322e45;
}
</style>
