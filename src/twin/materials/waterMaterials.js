import * as THREE from 'three';
import { WATER_VERT, WATER_FRAG, CHANNEL_WATER_VERT, CHANNEL_WATER_FRAG } from '../geometry/shaders.js';

/** 库区 / 河道水面材质工厂 */
export function createWaterMaterial(options = {}) {
  const {
    zone = 1,
    colorDeep = '#0e5f6b',
    colorShallow = '#2f9aa1',
    foamColor = '#c9f4f0',
    flowDir = [0.35, 1.0],
    speed = 1.0,
    opacity = 0.9,
    waveAmp = 0.14,
    gateFoam = 0.0
  } = options;

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFlowSpeed: { value: speed },
      uFlowDir: { value: new THREE.Vector2(...flowDir) },
      uOpacity: { value: opacity },
      uWaveAmp: { value: waveAmp },
      uGateFoam: { value: gateFoam },
      uAlarm: { value: 0 },
      uZone: { value: zone },
      uColorDeep: { value: new THREE.Color(colorDeep) },
      uColorShallow: { value: new THREE.Color(colorShallow) },
      uFoamColor: { value: new THREE.Color(foamColor) }
    },
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/** 渠道 / 闸前定向流动水面材质工厂 */
export function createChannelWaterMaterial(colorA = '#1b8a9b', colorB = '#63d5dc') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 1 },
      uAlarm: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: CHANNEL_WATER_VERT,
    fragmentShader: CHANNEL_WATER_FRAG
  });
}
