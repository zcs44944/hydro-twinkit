/**
 * 三维渲染引擎参数配置。
 * 与领域数据完全解耦，适配不同设备与大屏展示时只需调整此文件。
 */
export const SCENE_CONFIG = {
  renderer: {
    antialias: true,
    maxPixelRatio: 2,
    exposure: 0.98,
    shadows: true,
    shadowMapSize: 2048
  },
  camera: {
    fov: 46,
    near: 0.5,
    far: 1400,
    minDistance: 18,
    maxDistance: 360,
    maxPolarAngle: Math.PI * 0.485,
    dampingFactor: 0.06,
    screenSpacePanning: true,
    flyDuration: 1.65
  },
  lighting: {
    sunColor: 0xfff3df,
    sunIntensity: 1.55,
    sunPosition: [110, 175, 85],
    shadowBounds: 150,
    hemisphereSky: 0xdbeaf5,
    hemisphereGround: 0x5f6b50,
    hemisphereIntensity: 0.78,
    ambientColor: 0xcfe0e8,
    ambientIntensity: 0.22,
    fogColor: 0xa9c2cc,
    fogDensity: 0.0028,
    skyRadius: 600
  },
  stats: {
    interval: 0.5
  },
  water: {
    meshSize: 1100,
    segments: 120
  },
  terrain: {
    meshSize: 1100,
    segments: 240
  },
  vegetation: {
    seed: 20261228,
    maxSpots: 340,
    attempts: 1600
  },
  rain: {
    count: 2400,
    spread: 260,
    maxHeight: 90
  }
};
