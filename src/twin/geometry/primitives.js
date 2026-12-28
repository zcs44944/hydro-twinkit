import * as THREE from 'three';

/** 盒体构件快捷工厂 */
export function createBox(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** 圆柱构件快捷工厂 */
export function createCylinder(rt, rb, h, material, x = 0, y = 0, z = 0, segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

/** 为构件组及其所有子网格打上拾取标识 */
export function tagPickable(root, id, key = 'facilityId') {
  root.traverse((obj) => {
    if (obj.isMesh) obj.userData[key] = id;
  });
  root.userData[key] = id;
  return root;
}

/** 确定性伪随机数（用于植被布点，保证每次加载一致） */
export function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 递归释放 Group 下的几何体与材质（共享材质由调用方管理） */
export function disposeGroup(root) {
  root.traverse((obj) => {
    obj.geometry?.dispose();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
    else obj.material?.dispose();
  });
}
