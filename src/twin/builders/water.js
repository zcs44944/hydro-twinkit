import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { UP_LEVEL, DOWN_LEVEL, RES_LEVEL, DAM_CONFIG } from '../geometry/spatial.js';
import { createWaterMaterial } from '../materials/waterMaterials.js';

/** 水体图层：库区 / 渠首 / 下游三级水面，水位涨落、雨纹、流速与泡沫随工况联动 */
export function createWaterBodies() {
  const group = new THREE.Group();
  group.name = 'layer-water';
  const { meshSize, segments } = SCENE_CONFIG.water;
  const geometry = new THREE.PlaneGeometry(meshSize, meshSize, segments, segments);
  geometry.rotateX(-Math.PI / 2);

  const resMat = createWaterMaterial({
    zone: 2, colorDeep: '#0f4859', colorShallow: '#348296',
    flowDir: [0.35, 0.9], speed: 0.35, opacity: 0.95, waveAmp: 0.19
  });
  const resMesh = new THREE.Mesh(geometry, resMat);
  resMesh.position.y = RES_LEVEL;
  resMesh.renderOrder = 1;
  group.add(resMesh);

  const upMat = createWaterMaterial({
    zone: 0, colorDeep: '#13515e', colorShallow: '#3a8994',
    flowDir: [0.2, 1.0], speed: 0.7, opacity: 0.93
  });
  const upMesh = new THREE.Mesh(geometry, upMat);
  upMesh.position.y = UP_LEVEL;
  upMesh.renderOrder = 2;
  group.add(upMesh);

  const downMat = createWaterMaterial({
    zone: 1, colorDeep: '#104b5a', colorShallow: '#358a96',
    flowDir: [0.42, 0.9], speed: 1.0, gateFoam: 0.75, opacity: 0.94
  });
  const downMesh = new THREE.Mesh(geometry, downMat);
  downMesh.position.y = DOWN_LEVEL;
  downMesh.renderOrder = 3;
  group.add(downMesh);

  return {
    group,
    update(dt, time, condition) {
      const k = Math.min(1, dt * 2.2);
      const rain = condition.rain ?? 0;
      const resLevel = condition.reservoir ?? ((condition.upstream ?? UP_LEVEL) + DAM_CONFIG.reservoirOffset);
      const upLevel = condition.upstream ?? UP_LEVEL;
      const downLevel = condition.downstream ?? DOWN_LEVEL;
      resMesh.position.y += (resLevel - resMesh.position.y) * k;
      upMesh.position.y += (upLevel - upMesh.position.y) * k;
      downMesh.position.y += (downLevel - downMesh.position.y) * k;

      resMat.uniforms.uTime.value = time;
      upMat.uniforms.uTime.value = time;
      downMat.uniforms.uTime.value = time;
      [resMat, upMat, downMat].forEach((m) => { m.uniforms.uRain.value = rain; });

      resMat.uniforms.uFlowSpeed.value = 0.2 + condition.flowSpeed * 0.3;
      upMat.uniforms.uFlowSpeed.value = 0.3 + condition.flowSpeed * 0.55;
      downMat.uniforms.uFlowSpeed.value = condition.flowSpeed;
      upMat.uniforms.uGateFoam.value = condition.gateOpen * 0.55;
      downMat.uniforms.uGateFoam.value = condition.gateOpen * 1.25 + rain * 0.25;
      [resMat, upMat, downMat].forEach((m) => { m.uniforms.uAlarm.value = condition.alarm ? 1 : 0; });
    }
  };
}
