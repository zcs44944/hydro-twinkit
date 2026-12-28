import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';

/** 雨幕粒子图层（前端模拟，无真实气象数据） */
export function createRainSystem() {
  const { count, spread, maxHeight } = SCENE_CONFIG.rain;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * (maxHeight - 5) + 5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    speeds[i] = 28 + Math.random() * 22;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xa9dcf0, size: 0.55, transparent: true, opacity: 0,
    depthWrite: false, sizeAttenuation: true
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'rain-particles';
  points.frustumCulled = false;
  points.visible = false;

  return {
    points,
    update(dt, intensity) {
      const active = intensity > 0.02;
      points.visible = active;
      if (!active) return;
      mat.opacity = Math.min(0.65, intensity * 0.62);
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        arr[k + 1] -= speeds[i] * dt;
        arr[k] += dt * 4.5;
        if (arr[k + 1] < 2) {
          arr[k + 1] = maxHeight - 10 + Math.random() * 10;
          arr[k] = (Math.random() - 0.5) * spread;
          arr[k + 2] = (Math.random() - 0.5) * spread;
        }
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}
