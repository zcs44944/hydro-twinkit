import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import {
  terrainHeight, upstreamShoreX, downstreamLeftX, downstreamRightX
} from '../geometry/spatial.js';
import { TERRAIN_VERT, TERRAIN_FRAG } from '../geometry/shaders.js';
import { mulberry32 } from '../geometry/primitives.js';
import {
  createGrassTexture, createConcreteTexture, createRevetmentTexture, createRoadTexture
} from '../materials/textures.js';

/** 地形图层：高程地面、混凝土护坡、场区道路与实例化植被 */
export function createTerrain() {
  const group = new THREE.Group();
  group.name = 'layer-terrain';
  group.add(createTerrainMesh(), createRevetment(downstreamRightX, 3, 165, 1),
    createRevetment(downstreamLeftX, 6, 120, -1), createRoad());
  return group;
}

function createTerrainMesh() {
  const { meshSize, segments } = SCENE_CONFIG.terrain;
  const geo = new THREE.PlaneGeometry(meshSize, meshSize, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const surface = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const inPlatX = x > -88 && x < 16;
    const inPlatZ = z > -50 && z < 50;
    const inUpWater = z < -2 && x < upstreamShoreX(z);
    const inDownWater = z > 2 && x > downstreamLeftX(z) && x < downstreamRightX(z);
    surface[i] = inPlatX && inPlatZ && !inUpWater && !inDownWater ? 1.0 : 0.0;
  }
  geo.setAttribute('aSurface', new THREE.BufferAttribute(surface, 1));
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uGrass: { value: createGrassTexture(1) },
      uConcrete: { value: createConcreteTexture(1) }
    },
    vertexShader: TERRAIN_VERT,
    fragmentShader: TERRAIN_FRAG
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-base';
  mesh.receiveShadow = true;
  return mesh;
}

function createRevetment(shoreFn, zStart, zEnd, side) {
  const steps = 72;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = zStart + (zEnd - zStart) * t;
    const x = shoreFn(z);
    const lowY = side > 0 ? 1.2 : 1.4;
    const highY = terrainHeight(x + side * 11, z) + 0.25;
    positions.push(x + side * 0.5, lowY, z);
    positions.push(x + side * 11, Math.max(highY, lowY + 3), z);
    uvs.push(0, t * 18, 2.2, t * 18);
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: createRevetmentTexture(1, 1), roughness: 0.95, side: THREE.DoubleSide
  }));
  mesh.name = 'revetment';
  return mesh;
}

function createRoad() {
  const pts = [
    [-116, -28], [-102, 8], [-98, 46], [-94, 78], [-84, 112], [-62, 148], [-40, 180]
  ].map(([x, z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.18, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const segments = 90;
  const halfWidth = 3.1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const centerLine = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const nx = -tan.z;
    const nz = tan.x;
    const lx = p.x + nx * halfWidth;
    const lz = p.z + nz * halfWidth;
    const rx = p.x - nx * halfWidth;
    const rz = p.z - nz * halfWidth;
    positions.push(lx, terrainHeight(lx, lz) + 0.16, lz);
    positions.push(rx, terrainHeight(rx, rz) + 0.16, rz);
    uvs.push(0, t * 24, 1, t * 24);
    centerLine.push(p.x, p.y + 0.06, p.z);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const group = new THREE.Group();
  const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: createRoadTexture(1), roughness: 0.95, side: THREE.DoubleSide
  }));
  road.name = 'road';
  group.add(road);
  const dashPts = [];
  for (let i = 0; i < centerLine.length; i += 6) {
    dashPts.push(new THREE.Vector3(centerLine[i], centerLine[i + 1], centerLine[i + 2]));
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(dashPts),
    new THREE.LineDashedMaterial({ color: 0xe6ddb0, dashSize: 2.4, gapSize: 2.6, transparent: true, opacity: 0.75 })
  );
  line.computeLineDistances();
  group.add(line);
  return group;
}

/** 实例化树木（合批渲染，无外部纹理请求） */
export function createVegetation() {
  const group = new THREE.Group();
  group.name = 'layer-vegetation';
  const cfg = SCENE_CONFIG.vegetation;
  const rand = mulberry32(cfg.seed);
  const spots = [];
  const { platform } = SITE_TOPOLOGY;
  for (let i = 0; i < cfg.attempts && spots.length < cfg.maxSpots; i++) {
    const x = (rand() - 0.5) * 380;
    const z = (rand() - 0.5) * 380;
    const h = terrainHeight(x, z);
    if (h < 6.4) continue;
    if (x > platform.outerX[0] && x < platform.outerX[1] &&
        z > platform.outerZ[0] - 8 && z < platform.outerZ[1]) continue;
    if (z < -2 && x < upstreamShoreX(z) + 5) continue;
    if (z > 2 && x > downstreamLeftX(z) - 5 && x < downstreamRightX(z) + 5) continue;
    if (x < -85 && x > -108 && z > -35 && z < 150) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 5.5)) continue;
    spots.push({ x, y: h, z, s: 0.65 + rand() * 0.85, rot: rand() * Math.PI * 2 });
  }

  // 约 35% 为阔叶树，其余为针叶树，混合实例化绘制
  const conifers = spots.filter((_, i) => i % 3 !== 0);
  const broadleaf = spots.filter((_, i) => i % 3 === 0);
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.6, 6);
  trunkGeo.translate(0, 1.3, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5138, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);

  const coniferGeo = new THREE.ConeGeometry(1.5, 4.6, 7);
  coniferGeo.translate(0, 4.1, 0);
  const coniferMat = new THREE.MeshStandardMaterial({ color: 0x3f7a3c, roughness: 0.92, flatShading: true });
  const coniferCrowns = new THREE.InstancedMesh(coniferGeo, coniferMat, conifers.length);

  const broadGeo = new THREE.IcosahedronGeometry(1.9, 0);
  broadGeo.translate(0, 4.0, 0);
  const broadMat = new THREE.MeshStandardMaterial({ color: 0x5b9446, roughness: 0.92, flatShading: true });
  const broadCrowns = new THREE.InstancedMesh(broadGeo, broadMat, broadleaf.length);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let cIdx = 0;
  let bIdx = 0;
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    const tint = 0.86 + (i % 7) * 0.045;
    color.setRGB(tint, tint, tint);
    if (i % 3 === 0) {
      broadCrowns.setMatrixAt(bIdx, dummy.matrix);
      broadCrowns.setColorAt(bIdx, color);
      bIdx++;
    } else {
      coniferCrowns.setMatrixAt(cIdx, dummy.matrix);
      coniferCrowns.setColorAt(cIdx, color);
      cIdx++;
    }
  });
  trunks.instanceMatrix.needsUpdate = true;
  coniferCrowns.instanceMatrix.needsUpdate = true;
  broadCrowns.instanceMatrix.needsUpdate = true;
  if (coniferCrowns.instanceColor) coniferCrowns.instanceColor.needsUpdate = true;
  if (broadCrowns.instanceColor) broadCrowns.instanceColor.needsUpdate = true;
  group.add(trunks, coniferCrowns, broadCrowns);
  return group;
}
