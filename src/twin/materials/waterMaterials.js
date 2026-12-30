import * as THREE from 'three';
import {
  WATER_VERT, WATER_FRAG, CHANNEL_WATER_VERT, CHANNEL_WATER_FRAG,
  PIPE_WATER_VERT, PIPE_WATER_FRAG,
  SPILLWAY_VERT, SPILLWAY_FRAG,
  DAM_JET_VERT, DAM_JET_FRAG
} from '../geometry/shaders.js';

/** 库区 / 河道水面材质工厂 */
export function createWaterMaterial(options = {}) {
  const {
    zone = 1,
    colorDeep = '#125360',
    colorShallow = '#3b8b95',
    foamColor = '#d8eeec',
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
      uRain: { value: 0 },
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
export function createChannelWaterMaterial(colorA = '#145d6b', colorB = '#3d97a1') {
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

/** 闸孔泄流水舌材质工厂（每孔独立开度 uniform） */
export function createSpillwayMaterial(width = 6.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFlowSpeed: { value: 1 },
      uOpen: { value: 0 },
      uWidth: { value: width },
      uUpLevel: { value: 5.6 },
      uDownLevel: { value: 1.98 }
    },
    vertexShader: SPILLWAY_VERT,
    fragmentShader: SPILLWAY_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/** 大坝溢流表孔水舌材质工厂（每孔独立开度 uniform） */
export function createDamJetMaterial(width = 10, weirY = 11.8, centerX = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFlowSpeed: { value: 1 },
      uOpen: { value: 0 },
      uWidth: { value: width },
      uWeirY: { value: weirY },
      uCenterX: { value: centerX }
    },
    vertexShader: DAM_JET_VERT,
    fragmentShader: DAM_JET_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/** 透明管道内部水芯材质工厂（湍流 + 微气泡 + 渐变停流） */
export function createPipeWaterMaterial({ deep = '#0d4f63', shallow = '#59b9c9', isolate = '#6d4b22', repeat = 8 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFlow: { value: 1 },
      uRepeat: { value: repeat },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uIsolate: { value: new THREE.Color(isolate) }
    },
    vertexShader: PIPE_WATER_VERT,
    fragmentShader: PIPE_WATER_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide
  });
}
