import sources from './collection.json' with { type: 'json' }

export interface Character {
  id: string
  name: string
  collection: string
  folder: string
  source: string
  subject?: string
  subjectId?: string
  file?: File
}

const titles: Record<string, string> = {
  'genshin-impact': 'Genshin Impact',
  'wuthering-waves': 'Wuthering Waves',
  zzz: 'ZZZ',
  'arknights-endfield': 'Arknights Endfield',
  base: 'Base',
}

// The source path is the identity. Keep non-ZIP extensions to distinguish
// e.g. ThunderingMephis.rar and ThunderingMephis.zip in the same folder.
function entry(source: string): Character {
  const path = source.split('/')
  const scene = path[0] === 'scenes'
  const stem = path.pop()!.replace(scene ? /\.glb$/i : /\.zip$/i, '')
  const slug = stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const name = stem
    .replace(/[-_]/g, ' ')
    .replace(/([a-z0-9])([A-Z(])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/^[a-z]/, (letter) => letter.toUpperCase())
  return {
    id: [...path, slug].join('/'),
    name,
    collection: scene ? 'Scenes' : (titles[path[0]!] ?? path[0]!),
    folder: scene ? (titles[path[1]!] ?? path[1]!) : path.slice(1).join('/'),
    source,
  }
}

export const catalog = sources.map(entry)
for (const item of catalog) {
  if (item.collection !== 'Scenes') continue
  const subjectId = item.id.split('/').slice(1, -1).join('/')
  item.subjectId = subjectId
  item.subject = catalog.find((c) => c.id === subjectId)?.name.replace(/\.(rar|7z)$/i, '')
}

// Each render and its thumbnail share a key stem in the private catalog.
export const inventory = catalog.map(
  ({ id, name, collection, folder, subject, subjectId, source }) => {
    const kind = id.startsWith('scenes/') ? 'scene' : id.startsWith('base/') ? 'base' : 'character'
    const key = kind === 'character' ? 'characters/' + id : id
    return {
      id,
      name,
      kind,
      collection,
      folder,
      subject,
      subjectId,
      source,
      model: key + '.glb',
      thumbnail: key + '.png',
    }
  },
)

export function locationLabel(item: Character) {
  return [item.collection, item.folder, item.subject].filter(Boolean).join(' · ')
}

export function searchCatalog(items: Character[], query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/)
  return items.filter((item) => {
    const text = [item.name, locationLabel(item), item.source].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

// Keep imported geometry and textures local. Inspect the JSON chunk before
// passing the file to Babylon, which otherwise follows glTF resource paths.
export async function inspectGLB(file: File) {
  if (!file.name.toLowerCase().endsWith('.glb') || file.size < 20)
    throw Error('Choose a binary .glb model.')
  const header = new DataView(await file.slice(0, 20).arrayBuffer())
  const length = header.getUint32(12, true)
  if (
    header.getUint32(0, true) !== 0x46546c67 ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== file.size ||
    header.getUint32(16, true) !== 0x4e4f534a ||
    length > file.size - 20 ||
    length > 32 * 1024 * 1024
  )
    throw Error('Invalid GLB 2.0 header.')
  const json = JSON.parse(await file.slice(20, 20 + length).text())
  const resources = [...(json.buffers ?? []), ...(json.images ?? [])]
  if (resources.some((item) => item.uri && !item.uri.startsWith('data:'))) {
    throw Error('Use a self-contained GLB with embedded textures and buffers.')
  }
}
