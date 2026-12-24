import publication from './collection.json' with { type: 'json' }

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

// Only explicitly published scenes belong in this index. The subject is
// metadata, not a second catalog entry or a route to the reference model.
export const inventory = publication.items
export const catalog: Character[] = inventory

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
