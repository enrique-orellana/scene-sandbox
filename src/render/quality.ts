// Figure Haven's QualityLevel / QualitySettings contract. WebGPU multisampling is 1x or 4x.
type QualityLevel = 'Low' | 'Medium' | 'High'

interface QualitySettings {
  hardwareScalingLevel: number
  postProcessesEnabled: boolean
  msaaSamples: number
  bloomEnabled: boolean
  sharpenEnabled: boolean
}

export const presets: Record<QualityLevel, QualitySettings> = {
  Low: {
    hardwareScalingLevel: 1.35,
    postProcessesEnabled: true,
    msaaSamples: 1,
    bloomEnabled: false,
    sharpenEnabled: false,
  },
  Medium: {
    hardwareScalingLevel: 1,
    postProcessesEnabled: true,
    msaaSamples: 4,
    bloomEnabled: false,
    sharpenEnabled: false,
  },
  High: {
    hardwareScalingLevel: 0.8,
    postProcessesEnabled: true,
    msaaSamples: 4,
    bloomEnabled: false,
    sharpenEnabled: true,
  },
}

export const studios = {
  Softbox: { sky: '#35353e', ground: '#565864', key: '#fff1d5', rim: '#d3d5ff', angle: 38 },
  Sunset: { sky: '#6c3b35', ground: '#a06652', key: '#ffcf99', rim: '#ffad78', angle: 58 },
  Arctic: { sky: '#152f47', ground: '#356384', key: '#c0e5ff', rim: '#5bceff', angle: -40 },
  Noir: { sky: '#141418', ground: '#292831', key: '#eeeeff', rim: '#ffffff', angle: 73 },
}

export type Studio = keyof typeof studios
export interface Settings {
  quality: QualityLevel
  studio: Studio
  exposure: number
  envIntensity: number
  angle: number
  fov: number
  shadows: boolean
  turntable: boolean
}
export const defaults: Settings = {
  quality: 'High',
  studio: 'Softbox',
  exposure: 1,
  envIntensity: 0.65,
  angle: studios.Softbox.angle,
  fov: 28,
  shadows: true,
  turntable: false,
}
