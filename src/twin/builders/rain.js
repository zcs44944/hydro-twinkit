import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { RAIN_STREAK_VERT, RAIN_STREAK_FRAG } from '../geometry/shaders.js';

/** 写实斜向雨丝图层：实例化条带 + 风速倾斜 + 密度/长度随降雨强度联动 */
export function createRainSystem() {
  const { count, spread, maxHeight } = SCENE_CONFIG.rain;
  const geo = new THREE.PlaneGeometry(0.048, 1.0, 1, 1);
  const seeds = new Float32Array(count);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const lengths = new Float32Array(count);
  const yaws = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random();
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * (maxHeight - 4) + 4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    speeds[i] = 38 + Math.random() * 24;
    lengths[i] = 2.6 + Math.random() * 2.4;
    yaws[i] = Math.random() * Math.PI;
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: RAIN_STREAK_VERT,
    fragmentShader: RAIN_STREAK_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'rain-streaks';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.ignorePick = true;

  const group = new THREE.Group();
  group.name = 'layer-rain';
  group.add(mesh);

  const dummy = new THREE.Object3D();
  const WIND_SLANT = 0.19; // 风向导致的雨丝倾角（弧度）
  const WIND_DRIFT = 8.5;

  return {
    group,
    points: group, // 兼容旧版 builder 契约
    update(dt, intensity) {
      const active = intensity > 0.02;
      group.visible = active;
      if (!active) return;
      const visible = Math.max(1, Math.floor(count * Math.min(1, intensity)));
      mesh.count = visible;
      mat.uniforms.uOpacity.value = 0.12 + intensity * 0.38;
      const arr = positions;
      for (let i = 0; i < visible; i++) {
        const k = i * 3;
        arr[k + 1] -= speeds[i] * dt * (0.75 + intensity * 0.45);
        arr[k] += WIND_DRIFT * dt;
        if (arr[k + 1] < 1.5) {
          arr[k + 1] = maxHeight - 12 + Math.random() * 12;
          arr[k] = (Math.random() - 0.5) * spread;
          arr[k + 2] = (Math.random() - 0.5) * spread;
        } else if (arr[k] > spread / 2) {
          arr[k] = -spread / 2;
        }
        dummy.position.set(arr[k], arr[k + 1], arr[k + 2]);
        dummy.rotation.set(0, yaws[i], WIND_SLANT);
        dummy.scale.set(0.75 + intensity * 0.5, lengths[i] * (0.75 + intensity * 0.6), 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
