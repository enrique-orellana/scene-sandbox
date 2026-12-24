export interface Character {
  id: string
  name: string
  role: string
  file?: File
}

export const catalog: Character[] = [
  { id: 'black-armored-knight', name: 'Vesper', role: 'Black Knight' },
  { id: 'female-fantasy-warrior', name: 'Freya', role: 'Shieldmaiden' },
  { id: 'female-samurai-warrior', name: 'Kaida', role: 'Samurai' },
  { id: 'dark-elf-warrior', name: 'Nyx', role: 'Dark Elf' },
  { id: 'female-knight-in-armor', name: 'Aurelia', role: 'Silver Knight' },
  { id: 'fantasy-warrior-character', name: 'Ronan', role: 'Vanguard' },
  { id: 'female-elf-warrior', name: 'Elara', role: 'Elven Guard' },
  { id: 'cyber-samurai-character', name: 'Kairo', role: 'Cyber Samurai' },
  { id: 'wandering-ronin-samurai', name: 'Ren', role: 'Ronin' },
  { id: 'elf-mage-character', name: 'Sylva', role: 'Elven Mage' },
  { id: 'armored-fantasy-knight', name: 'Galen', role: 'Knight' },
]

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
