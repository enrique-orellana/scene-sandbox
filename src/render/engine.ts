import { Engine } from '@babylonjs/core/Engines/engine'
import { WebGPUEngine } from '@babylonjs/core/Engines/webgpuEngine'
import '@babylonjs/core/Engines/WebGPU/Extensions/index'
import '@babylonjs/core/Engines/Extensions/index'

export async function initEngine(host: HTMLElement, preferWebGPU = true) {
  // A canvas that has acquired a WebGPU context cannot be reused for WebGL.
  function mountCanvas() {
    const canvas = document.createElement('canvas')
    canvas.setAttribute(
      'aria-label',
      '3D viewport. Drag to orbit, scroll to zoom, right-drag to pan.',
    )
    host.replaceChildren(canvas)
    return canvas
  }
  const options = {
    antialias: true,
    useHighPrecisionMatrix: true,
    powerPreference: 'high-performance' as const,
  }
  if (preferWebGPU && 'gpu' in navigator) {
    let gpu: WebGPUEngine | undefined
    try {
      gpu = new WebGPUEngine(mountCanvas(), {
        ...options,
        enableAllFeatures: true,
        setMaximumLimits: true,
      })
      await gpu.initAsync()
      return { engine: gpu, backend: 'WebGPU' }
    } catch (error) {
      console.warn('WebGPU unavailable, retrying with WebGL', error)
      try {
        gpu?.dispose()
      } catch {
        /* The adapter may have failed before creating a device. */
      }
    }
  }
  const engine = new Engine(mountCanvas(), true, { ...options, premultipliedAlpha: false })
  return { engine, backend: engine.webGLVersion >= 2 ? 'WebGL 2' : 'WebGL' }
}
