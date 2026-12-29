import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import {
  terrainHeight, reservoirRightX, headLeftX, headRightX,
  downstreamLeftX, downstreamRightX, DAM_CONFIG, APRON_Y
} from '../geometry/spatial.js';
import { TERRAIN_VERT, TERRAIN_FRAG } from '../geometry/shaders.js';
import { mulberry32 } from '../geometry/primitives.js';
import {
  createGrassTexture, createConcreteTexture, createRevetmentTexture, createRoadTexture
} from '../materials/textures.js';

/** 地形图层：高差地面、护坡阶地、场区道路、照明与块石细节 */
export function createTerrain() {
  const group = new THREE.Group();
  group.name = 'layer-terrain';
  const uniforms = {
    uGrass: { value: createGrassTexture(1) },
    uConcrete: { value: createConcreteTexture(1) },
    uRain: { value: 0 },
    uResLevel: { value: SITE_TOPOLOGY.levels.reservoir },
    uUpLevel: { value: SITE_TOPOLOGY.levels.upstream },
    uDownLevel: { value: SITE_TOPOLOGY.levels.downstream },
    uDamZ: { value: DAM_CONFIG.z }
  };
  group.add(
    createTerrainMesh(uniforms),
    createRevetment(reservoirRightX, DAM_CONFIG.z - 130, DAM_CONFIG.z - 4, -1),
    createRevetment(headRightX, DAM_CONFIG.z + 6, -4, 1),
    createRevetment(downstreamRightX, 3, 165, 1),
    createRevetment(downstreamLeftX, 6, 120, -1),
    createRoad(),
    createRockField(),
    createPlatformWall()
  );
  // 通过 Group 挂载更新钩子：与现有图层/拾取/销毁逻辑完全兼容
  group.update = (condition) => {
    uniforms.uRain.value = condition.rain ?? 0;
    uniforms.uResLevel.value = condition.reservoir ?? ((condition.upstream ?? 5.6) + 3.4);
    uniforms.uUpLevel.value = condition.upstream ?? 5.6;
    uniforms.uDownLevel.value = condition.downstream ?? 1.98;
  };
  return group;
}

function createTerrainMesh(uniforms) {
  const { meshSize, segments } = SCENE_CONFIG.terrain;
  const geo = new THREE.PlaneGeometry(meshSize, meshSize, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const surface = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const { platform } = SITE_TOPOLOGY;
    const inPlatX = x > platform.outerX[0] && x < platform.outerX[1];
    const inPlatZ = z > platform.outerZ[0] && z < platform.outerZ[1];
    surface[i] = inPlatX && inPlatZ ? 1.0 : 0.0;
  }
  geo.setAttribute('aSurface', new THREE.BufferAttribute(surface, 1));
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: TERRAIN_VERT,
    fragmentShader: TERRAIN_FRAG
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-base';
  mesh.receiveShadow = true;
  return mesh;
}

function createRevetment(shoreFn, zStart, zEnd, side) {
  const steps = 84;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = zStart + (zEnd - zStart) * t;
    const x = shoreFn(z);
    const lowY = z < DAM_CONFIG.z ? -4.6 : 1.0;
    const highY = terrainHeight(x + side * 11, z) + 0.25;
    positions.push(x + side * 0.5, lowY, z);
    positions.push(x + side * 11, Math.max(highY, lowY + 3), z);
    uvs.push(0, t * 20, 2.2, t * 20);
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
  mesh.receiveShadow = true;
  return mesh;
}

/** 站区临河防洪墙：沿平台东缘隔开主河道，地坪高于渠首洪水位 */
function createPlatformWall() {
  const group = new THREE.Group();
  const { platform } = SITE_TOPOLOGY;
  const wallMat = new THREE.MeshStandardMaterial({
    map: createConcreteTexture(10), color: 0xb9beb7, roughness: 0.94
  });
  const h = APRON_Y - 5.8;
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, h, platform.outerZ[1] - platform.outerZ[0]),
    wallMat
  );
  wall.position.set(
    platform.outerX[1] - 0.45,
    5.8 + h / 2,
    (platform.outerZ[0] + platform.outerZ[1]) / 2
  );
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);
  // 防洪墙顶防浪檐与栏杆立柱
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.35, platform.outerZ[1] - platform.outerZ[0]),
    new THREE.MeshStandardMaterial({ color: 0xd2d9d4, roughness: 0.8 })
  );
  cap.position.set(wall.position.x, APRON_Y + 0.15, wall.position.z);
  group.add(cap);
  return group;
}

function createRoad() {
  const pts = [
    [-116, -28], [-102, 8], [-98, 46], [-94, 78], [-84, 112], [-62, 148], [-40, 180]
  ].map(([x, z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.18, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const segments = 96;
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
    uvs.push(0, t * 26, 1, t * 26);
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
  road.receiveShadow = true;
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

  // 沿路路灯与护栏立柱（实例化，增强场地尺度感）
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 5.6, 6);
  poleGeo.translate(0, 2.8, 0);
  const lampGeo = new THREE.BoxGeometry(1.1, 0.18, 0.4);
  lampGeo.translate(0.45, 5.6, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x7d8b92, roughness: 0.6, metalness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 });
  const count = 14;
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, count);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const side = i % 2 === 0 ? 1 : -1;
    const x = p.x + -tan.z * (halfWidth + 0.9) * side;
    const z = p.z + tan.x * (halfWidth + 0.9) * side;
    dummy.position.set(x, terrainHeight(x, z), z);
    dummy.rotation.set(0, Math.atan2(-tan.z, tan.x) + (side < 0 ? Math.PI : 0), 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    lamps.setMatrixAt(i, dummy.matrix);
  }
  poles.instanceMatrix.needsUpdate = true;
  lamps.instanceMatrix.needsUpdate = true;
  group.add(poles, lamps);
  return group;
}

/** 河岸与坝肩块石群：实例化低模碎石，强化坡面与峡岸质感 */
function createRockField() {
  const rand = mulberry32(90421);
  const spots = [];
  for (let i = 0; i < 900 && spots.length < 260; i++) {
    const x = (rand() - 0.5) * 420;
    const z = (rand() - 0.5) * 420;
    const h = terrainHeight(x, z);
    const nearRiver =
      z > 2 && Math.abs(Math.min(x - downstreamLeftX(z), downstreamRightX(z) - x)) < 18;
    const nearReservoir = z < DAM_CONFIG.z + 25 && z > DAM_CONFIG.z - 80 && h > 3;
    const nearDamAbutment = Math.abs(z - DAM_CONFIG.z) < 38 && (x < -100 || x > 80);
    const steep = h > 10 && Math.sin(x * 0.11 + z * 0.07) > 0.25;
    if (!nearRiver && !nearReservoir && !nearDamAbutment && !steep) continue;
    if (x > -98 && x < -18 && z > -62 && z < 60) continue;
    if (z < 2 && z > DAM_CONFIG.z && x > headLeftX(z) - 4 && x < headRightX(z) + 4) continue;
    spots.push({ x, y: h, z, s: 0.5 + rand() * 1.9, rot: rand() * 6.28, tint: 0.72 + rand() * 0.36 });
  }
  const geo = new THREE.DodecahedronGeometry(1, 0);
  geo.scale(1.3, 0.72, 1.0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9b9b90, roughness: 0.98, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y + s.s * 0.22, s.z);
    dummy.rotation.set(s.tint * 0.3, s.rot, 0.12);
    dummy.scale.setScalar(s.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.setRGB(s.tint * 0.72, s.tint * 0.73, s.tint * 0.68);
    mesh.setColorAt(i, color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'bank-rocks';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** 实例化树木与坡面灌木：多层树冠、树干分叉、按高程分色 */
export function createVegetation() {
  const group = new THREE.Group();
  group.name = 'layer-vegetation';
  const cfg = SCENE_CONFIG.vegetation;
  const rand = mulberry32(cfg.seed);
  const spots = [];
  const { platform } = SITE_TOPOLOGY;
  for (let i = 0; i < cfg.attempts && spots.length < cfg.maxSpots; i++) {
    const x = (rand() - 0.5) * 420;
    const z = (rand() - 0.5) * 420;
    const h = terrainHeight(x, z);
    if (h < 2.9) continue;
    if (x > platform.outerX[0] - 6 && x < platform.outerX[1] + 4 &&
        z > platform.outerZ[0] - 8 && z < platform.outerZ[1] + 8) continue;
    if (z < 2 && z > DAM_CONFIG.z && x > headLeftX(z) - 5 && x < headRightX(z) + 5) continue;
    if (z < DAM_CONFIG.z + 10 && z > DAM_CONFIG.z - 10 && x > DAM_CONFIG.xRange[0] - 8 && x < DAM_CONFIG.xRange[1] + 34) continue;
    if (z > 2 && x > downstreamLeftX(z) - 5 && x < downstreamRightX(z) + 5) continue;
    if (x < -85 && x > -108 && z > -35 && z < 150) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 5.2)) continue;
    spots.push({
      x, y: h, z, s: 0.62 + rand() * 0.95, rot: rand() * Math.PI * 2,
      kind: i % 3 === 0 ? 'broad' : 'conifer', tint: rand()
    });
  }

  const conifers = spots.filter((s) => s.kind === 'conifer');
  const broadleaf = spots.filter((s) => s.kind === 'broad');
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const setInstance = (mesh, idx, s, yOffset = 0, scaleMul = 1) => {
    dummy.position.set(s.x, s.y + yOffset, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.s * scaleMul);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  };

  // 树干（带轻微分支的锥台）
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.28, 3.1, 7);
  trunkGeo.translate(0, 1.55, 0);
  const trunks = new THREE.InstancedMesh(
    trunkGeo, new THREE.MeshStandardMaterial({ color: 0x6b5138, roughness: 1 }), spots.length
  );
  spots.forEach((s, i) => {
    setInstance(trunks, i, s);
    color.setRGB(0.82 + s.tint * 0.25, 0.78 + s.tint * 0.2, 0.72 + s.tint * 0.18);
    trunks.setColorAt(i, color);
  });

  // 针叶树：三层错落圆锥树冠，比单层锥体更有层次
  const tierGeos = [
    new THREE.ConeGeometry(1.75, 2.8, 8),
    new THREE.ConeGeometry(1.35, 2.6, 8),
    new THREE.ConeGeometry(0.92, 2.3, 7)
  ];
  tierGeos[0].translate(0, 3.6, 0);
  tierGeos[1].translate(0, 5.0, 0);
  tierGeos[2].translate(0, 6.3, 0);
  const coniferMats = [0x356339, 0x3f7641, 0x4a8549].map((c) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true })
  );
  const coniferTiers = tierGeos.map((g, i) => new THREE.InstancedMesh(g, coniferMats[i], conifers.length));
  conifers.forEach((s, i) => {
    coniferTiers.forEach((mesh) => {
      setInstance(mesh, i, s);
      const elevTint = s.y > 14 ? 0.82 : 1.0;
      color.setRGB((0.84 + s.tint * 0.24) * elevTint, (0.9 + s.tint * 0.2) * elevTint, 0.82 + s.tint * 0.16);
      mesh.setColorAt(i, color);
    });
  });

  // 阔叶树：主干 + 3 团错落树冠
  const crownGeo = new THREE.IcosahedronGeometry(1.55, 0);
  const broadCrowns = new THREE.InstancedMesh(
    crownGeo, new THREE.MeshStandardMaterial({ color: 0x5d9448, roughness: 0.9, flatShading: true }), broadleaf.length * 3
  );
  broadleaf.forEach((s, i) => {
    const offsets = [[-0.65, 4.3, 0.3, 1.0], [0.72, 4.05, -0.25, 0.92], [0.05, 5.35, 0.15, 0.86]];
    offsets.forEach(([ox, oy, oz, mul], k) => {
      dummy.position.set(s.x + ox * s.s, s.y + oy * s.s, s.z + oz * s.s);
      dummy.rotation.set(0, s.rot + k * 1.1, 0);
      dummy.scale.setScalar(s.s * mul);
      dummy.updateMatrix();
      const idx = i * 3 + k;
      broadCrowns.setMatrixAt(idx, dummy.matrix);
      color.setRGB(0.78 + s.tint * 0.3 + k * 0.03, 0.88 + s.tint * 0.22, 0.72 + s.tint * 0.2);
      broadCrowns.setColorAt(idx, color);
    });
  });

  // 坡面灌木与草丛（低矮实例化，填充地面细节）
  const bushSpots = [];
  for (let i = 0; i < 700 && bushSpots.length < 340; i++) {
    const x = (rand() - 0.5) * 360;
    const z = (rand() - 0.5) * 360;
    const h = terrainHeight(x, z);
    if (h < 3.0 || h > 28) continue;
    if (x > -94 && x < -20 && z > -58 && z < 56) continue;
    if (z < 2 && z > DAM_CONFIG.z && x > headLeftX(z) - 4 && x < headRightX(z) + 4) continue;
    if (z > 2 && x > downstreamLeftX(z) - 3 && x < downstreamRightX(z) + 3) continue;
    bushSpots.push({ x, y: h, z, s: 0.35 + rand() * 0.65, rot: rand() * 6.28, tint: rand() });
  }
  const bushGeo = new THREE.DodecahedronGeometry(0.85, 0);
  bushGeo.scale(1.2, 0.68, 1.0);
  bushGeo.translate(0, 0.4, 0);
  const bushes = new THREE.InstancedMesh(
    bushGeo, new THREE.MeshStandardMaterial({ color: 0x6b8a4b, roughness: 0.95, flatShading: true }), bushSpots.length
  );
  bushSpots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.s);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    color.setRGB(0.7 + s.tint * 0.3, 0.85 + s.tint * 0.25, 0.62 + s.tint * 0.2);
    bushes.setColorAt(i, color);
  });

  const all = [trunks, ...coniferTiers, broadCrowns, bushes];
  all.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  group.add(...all);
  return group;
}
