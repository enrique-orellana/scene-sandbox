// Adapted from Figure Haven's ThreeDScene.vue. No Vue or store state lives in the renderer.
import { Animation } from '@babylonjs/core/Animations/animation'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import { HDRCubeTexture } from '@babylonjs/core/Materials/Textures/hdrCubeTexture'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader'
import { CreateLathe } from '@babylonjs/core/Meshes/Builders/latheBuilder'
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Scene } from '@babylonjs/core/scene'
import type { AssetContainer } from '@babylonjs/core/assetContainer'
import '@babylonjs/loaders/glTF'
import { GLTFFileLoader } from '@babylonjs/loaders/glTF/glTFFileLoader'
import { initEngine } from './engine'
import { presets, studios, type Settings } from './quality'

export async function createScene(
  host: HTMLElement,
  settings: Settings,
  preferGPU = true,
  onZoom?: (percent: number) => void,
) {
  Animation.AllowMatricesInterpolation = true
  GLTFFileLoader.IncrementalLoading = false
  const { engine, backend } = await initEngine(host, preferGPU)
  const canvas = engine.getRenderingCanvas()!
  const scene = new Scene(engine)
  scene.useRightHandedSystem = true
  const camera = new ArcRotateCamera('main', Math.PI / 2, 1.45, 4, new Vector3(0, 1, 0), scene)
  // Left and right browse the catalog even when the canvas has focus.
  camera.keysLeft = []
  camera.keysRight = []
  camera.attachControl(canvas, false)
  camera.fov = (settings.fov * Math.PI) / 180
  camera.minZ = 0.015
  camera.maxZ = 90
  camera.lowerRadiusLimit = 0.22
  camera.upperRadiusLimit = 9.8
  camera.lowerBetaLimit = 0.08
  camera.upperBetaLimit = Math.PI / 2
  camera.wheelDeltaPercentage = 0.015
  camera.pinchDeltaPercentage = 0.01
  camera.panningSensibility = 650
  camera.inertia = 0.78

  const environment = new HDRCubeTexture('/studio/studio.hdr', scene, 256, false, true, false, true)
  scene.environmentTexture = environment
  scene.imageProcessingConfiguration.toneMappingEnabled = true
  scene.imageProcessingConfiguration.toneMappingType =
    ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL
  const pipeline = new DefaultRenderingPipeline('studio', true, scene, [camera])
  pipeline.sharpen.edgeAmount = 0.16
  const fill = new HemisphericLight('fill', Vector3.Up(), scene)
  fill.intensity = 0.22
  const key = new DirectionalLight('key', new Vector3(0, -1, 0), scene)
  key.intensity = 2.15
  key.shadowMinZ = 0.1
  key.shadowMaxZ = 12
  key.shadowFrustumSize = 4.7
  const rim = new DirectionalLight('rim', new Vector3(-0.7, -0.42, 1).normalize(), scene)
  rim.intensity = 3.1
  const shadow = new ShadowGenerator(2048, key)
  shadow.useContactHardeningShadow = true
  shadow.contactHardeningLightSizeUVRatio = 0.06
  shadow.bias = 0.00012
  shadow.normalBias = 0.002

  // A curved studio sweep removes the horizon from every camera angle.
  const profile = [new Vector3(0, 0, 0), new Vector3(1.8, 0, 0)]
  for (let i = 0; i <= 32; i++) {
    const a = (i * Math.PI) / 64
    profile.push(new Vector3(7 + 4 * Math.sin(a), 4 - 4 * Math.cos(a), 0))
  }
  profile.push(new Vector3(11, 24, 0))
  const floor = CreateLathe(
    'sweep',
    {
      shape: profile,
      tessellation: 128,
      sideOrientation: 2,
    },
    scene,
  )
  const matte = new PBRMaterial('matte', scene)
  matte.roughness = 0.88
  matte.metallic = 0
  floor.material = matte
  floor.receiveShadows = true
  const contact = CreateGround('contact', { width: 1, height: 1 }, scene)
  contact.position.y = 0.003
  const falloff = new DynamicTexture('contact gradient', 256, scene, false)
  const context = falloff.getContext()
  const fade = context.createRadialGradient(128, 128, 0, 128, 128, 128)
  fade.addColorStop(0, 'rgba(0,0,0,.7)')
  fade.addColorStop(0.47, 'rgba(0,0,0,.31)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 256, 256)
  falloff.hasAlpha = true
  falloff.update()
  const occlusion = new StandardMaterial('contact falloff', scene)
  occlusion.disableLighting = true
  occlusion.opacityTexture = falloff
  contact.material = occlusion

  let active: AssetContainer | undefined
  let extent = new Vector3(1, 2, 1)
  let currentQuality = ''
  let rotating = false
  let request = 0
  let disposed = false

  function configure(s: Settings) {
    const fov = (s.fov * Math.PI) / 180
    if (camera.fov !== fov) {
      camera.fov = fov
      preserveFraming()
    }
    const q = presets[s.quality]
    if (currentQuality !== s.quality) {
      currentQuality = s.quality
      engine.setHardwareScalingLevel(
        Math.max(0.5, q.hardwareScalingLevel / Math.min(devicePixelRatio, 2)),
      )
      scene.postProcessesEnabled = q.postProcessesEnabled
      pipeline.samples = Math.min(q.msaaSamples, engine.getCaps().maxMSAASamples || 1)
      pipeline.bloomEnabled = q.bloomEnabled
      pipeline.sharpenEnabled = q.sharpenEnabled
      pipeline.fxaaEnabled = q.msaaSamples === 1
      engine.resize()
    }
    const studio = studios[s.studio]
    const angle = (s.angle * Math.PI) / 180
    key.position.set(-4 * Math.sin(angle), 5, 4 * Math.cos(angle))
    key.setDirectionToTarget(new Vector3(0, 1, 0))
    key.diffuse = key.specular = Color3.FromHexString(studio.key)
    rim.diffuse = rim.specular = Color3.FromHexString(studio.rim)
    scene.clearColor = Color4.FromColor3(Color3.FromHexString(studio.sky).toLinearSpace(), 1)
    matte.albedoColor = Color3.FromHexString(studio.ground).toLinearSpace()
    scene.environmentIntensity = s.envIntensity
    scene.imageProcessingConfiguration.exposure = s.exposure
    scene.shadowsEnabled = s.shadows
    contact.isVisible = s.shadows
    rotating = s.turntable
  }

  let portraitMode = false
  let framingRadius = 1
  // Measure relative to the selected framing, including wheel and pinch gestures.
  camera.onViewMatrixChangedObservable.add(() => {
    onZoom?.(Math.round((100 * framingRadius) / camera.radius))
  })
  function fitRadius() {
    const aspect = engine.getAspectRatio(camera)
    const padding = Math.max(0.67, 0.56 + 88 / Math.max(250, canvas.clientHeight))
    const fit = portraitMode
      ? extent.y * 0.235
      : Math.max(extent.y * padding, (Math.max(extent.x, extent.z) * 0.63) / aspect)
    return Math.min(9.8, fit / Math.tan(camera.fov / 2))
  }
  function reset(portrait = false) {
    portraitMode = portrait
    camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0
    camera.inertialPanningX = camera.inertialPanningY = 0
    camera.setTarget(new Vector3(0, extent.y * (portrait ? 0.804 : 0.435), 0))
    camera.alpha = Math.PI / 2 + (portrait ? 0.25 : 0.29)
    camera.beta = portrait ? 1.52 : 1.455
    camera.radius = framingRadius = fitRadius()
  }

  async function load(source: string | File) {
    const ticket = ++request
    const assets = await LoadAssetContainerAsync(source, scene, { pluginExtension: '.glb' })
    if (ticket !== request || disposed) {
      assets.dispose()
      return
    }
    const meshes = assets.meshes.filter((m) => m.getTotalVertices() > 0)
    const min = new Vector3(Infinity, Infinity, Infinity)
    const max = min.scale(-1)
    for (const mesh of meshes) {
      mesh.computeWorldMatrix(true)
      const bounds = mesh.getBoundingInfo().boundingBox
      min.minimizeInPlace(bounds.minimumWorld)
      max.maximizeInPlace(bounds.maximumWorld)
      mesh.receiveShadows = true
      if (mesh.material instanceof PBRMaterial) mesh.material.enableSpecularAntiAliasing = true
    }
    const size = max.subtract(min)
    const longest = Math.max(size.x, size.y, size.z)
    if (!Number.isFinite(longest) || longest <= 0) {
      assets.dispose()
      throw new Error('No visible geometry found in this GLB.')
    }
    const pivot = new TransformNode('modelRoot', scene)
    const scale = 2 / longest
    pivot.scaling.setAll(scale)
    const center = Vector3.Center(min, max)
    pivot.position.set(-center.x * scale, -min.y * scale, -center.z * scale)
    for (const node of assets.rootNodes) node.parent = pivot
    assets.transformNodes.push(pivot)
    assets.addAllToScene()
    active?.dispose()
    active = assets
    extent = size.scale(scale)
    contact.scaling.set(Math.max(1.45, extent.x * 1.5), 1, Math.max(1, extent.z * 1.36))
    shadow.getShadowMap()!.renderList = meshes
    reset()
    return meshes.reduce((count, mesh) => {
      const vertices = mesh.getTotalIndices() || mesh.getTotalVertices()
      return count + Math.floor(vertices / 3)
    }, 0)
  }
  function preserveFraming() {
    const next = fitRadius()
    camera.radius *= next / framingRadius
    framingRadius = next
  }
  configure(settings)
  const observer = new ResizeObserver(() => {
    engine.resize()
    preserveFraming()
  })
  observer.observe(host)
  engine.runRenderLoop(() => {
    if (rotating) camera.alpha += Math.min(engine.getDeltaTime(), 80) * 0.00032
    scene.render()
  })
  return {
    backend,
    configure,
    reset,
    load,
    zoom(factor: number) {
      camera.inertialRadiusOffset = 0
      camera.radius = Math.max(
        camera.lowerRadiusLimit!,
        Math.min(camera.upperRadiusLimit!, camera.radius * factor),
      )
    },
    capture() {
      return new Promise<string>((resolve) => {
        engine.onEndFrameObservable.addOnce(() => resolve(canvas.toDataURL('image/png')))
      })
    },
    dispose() {
      disposed = true
      request++
      observer.disconnect()
      engine.stopRenderLoop()
      active?.dispose()
      scene.dispose()
      engine.dispose()
    },
  }
}
export type Viewer = Awaited<ReturnType<typeof createScene>>
