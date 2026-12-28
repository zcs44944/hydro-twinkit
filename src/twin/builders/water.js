import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { UP_LEVEL, DOWN_LEVEL } from '../geometry/spatial.js';
import { createWaterMaterial } from '../materials/waterMaterials.js';

/** 水体图层：上游库区与下游河道，水位 / 流速 / 泡沫 / 预警色随工况联动 */
export function createWaterBodies() {
  const group = new THREE.Group();
  group.name = 'layer-water';
  const { meshSize, segments } = SCENE_CONFIG.water;
  const geometry = new THREE.PlaneGeometry(meshSize, meshSize, segments, segments);
  geometry.rotateX(-Math.PI / 2);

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
    update(time, condition) {
      upMat.uniforms.uTime.value = time;
      downMat.uniforms.uTime.value = time;
      upMesh.position.y += (condition.upstream - upMesh.position.y) * 0.06;
      downMesh.position.y += (condition.downstream - downMesh.position.y) * 0.06;
      upMat.uniforms.uFlowSpeed.value = 0.3 + condition.flowSpeed * 0.55;
      downMat.uniforms.uFlowSpeed.value = condition.flowSpeed;
      upMat.uniforms.uGateFoam.value = condition.gateOpen * 0.55;
      downMat.uniforms.uGateFoam.value = condition.gateOpen * 1.25 + condition.rain * 0.25;
      upMat.uniforms.uAlarm.value = condition.alarm ? 1 : 0;
      downMat.uniforms.uAlarm.value = condition.alarm ? 1 : 0;
    }
  };
}
