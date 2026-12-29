import * as THREE from 'three';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import { DAM_CONFIG, damAxisZ } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import { createConcreteTexture, createRevetmentTexture } from '../materials/textures.js';
import { createDamJetMaterial, createPipeWaterMaterial } from '../materials/waterMaterials.js';

/**
 * 拦河重力拱坝构建器：坝体、五孔溢流表孔与弧形闸门、两孔底孔、坝趾消力池与水尺。
 * 所有可交互子组通过 tagPickable 写入 facilityId，与 domain/facilities.data.js 一一对应。
 */

function createMaterials() {
  const tex = () => createConcreteTexture(4);
  return {
    concrete: new THREE.MeshStandardMaterial({ map: tex(), color: 0xb6beb8, roughness: 0.92, side: THREE.DoubleSide }),
    concreteDark: new THREE.MeshStandardMaterial({ map: tex(), color: 0x9aa39d, roughness: 0.95 }),
    chute: new THREE.MeshStandardMaterial({ map: createRevetmentTexture(6, 3), color: 0xaab2ac, roughness: 0.94 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x53646d, roughness: 0.48, metalness: 0.68 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0x9dadaf, roughness: 0.42, metalness: 0.62 }),
    gate: new THREE.MeshStandardMaterial({ color: 0x3f5d69, roughness: 0.5, metalness: 0.6 }),
    alarm: new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x8a4100, emissiveIntensity: 0.5, roughness: 0.5 }),
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x3a1d00, roughness: 0.5 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x333d44, roughness: 0.82 }),
    white: new THREE.MeshStandardMaterial({ color: 0xd2d9d4, roughness: 0.78 }),
    gauge: new THREE.MeshBasicMaterial({ color: 0x2ef0ff })
  };
}

/** 梯形坝段棱柱（上游竖直、下游斜坡），共享几何以减少显存 */
function buildMonolithGeometry(width, baseY, crestY, zUp, zCrestDown, zBaseDown) {
  const hw = width / 2;
  const A = [-hw, baseY, zUp];
  const B = [-hw, crestY, zUp];
  const C = [-hw, crestY, zCrestDown];
  const D = [-hw, baseY, zBaseDown];
  const A2 = [hw, baseY, zUp];
  const B2 = [hw, crestY, zUp];
  const C2 = [hw, crestY, zCrestDown];
  const D2 = [hw, baseY, zBaseDown];
  const positions = [];
  const quad = (a, b, c, d) => positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad(A, B, C, D);
  quad(A2, D2, C2, B2);
  quad(B, B2, C2, C);
  quad(A, D, D2, A2);
  quad(A, A2, B2, B);
  quad(C, C2, D2, D);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function addArchSegment(group, geo, material, x, extraYaw = 0) {
  const [x0, x1] = DAM_CONFIG.xRange;
  const u = (x - x0) / (x1 - x0);
  const slope = -(DAM_CONFIG.arch * Math.PI / (x1 - x0)) * Math.cos(u * Math.PI);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, 0, damAxisZ(x));
  mesh.rotation.y = -Math.atan(slope) + extraYaw;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function createDam() {
  const group = new THREE.Group();
  group.name = 'layer-dam';
  const MAT = createMaterials();
  const animated = { bays: [], outlets: [], gaugeMarkers: [], sprayMats: [] };
  const pickables = [];

  const { baseY, crestY, spillway, xRange } = DAM_CONFIG;
  const weirY = spillway.weirY;
  const bw = spillway.bayWidth;
  const spillStart = spillway.centerX - (spillway.bays * bw) / 2;
  const spillEnd = spillway.centerX + (spillway.bays * bw) / 2;

  // ── 重力坝主体：左岸坝段 + 右岸坝段 + 中部溢流堰底坎 ──────────
  const main = new THREE.Group();
  const fullGeo = buildMonolithGeometry(12.4, baseY, crestY, -4.5, 2.5, 12.5);
  const weirGeo = buildMonolithGeometry(12.4, baseY, weirY, -4.5, 3.0, 12.5);
  const segments = [];
  for (let x = xRange[0]; x < spillStart; x += 11.8) segments.push({ x: Math.min(x + 5.9, spillStart - 5.9), full: true });
  for (let x = spillEnd; x < xRange[1]; x += 11.8) segments.push({ x: Math.min(x + 5.9, xRange[1] - 5.9), full: true });
  segments.forEach(({ x, full }) => addArchSegment(main, full ? fullGeo : weirGeo, MAT.concrete, x));
  for (let x = spillStart; x < spillEnd; x += 11.8) {
    addArchSegment(main, weirGeo, MAT.chute, Math.min(x + 5.9, spillEnd - 5.9));
  }

  // 坝顶公路、防浪墙与栏杆灯柱
  const roadParts = [
    [xRange[0], spillStart], [spillEnd, xRange[1]]
  ];
  roadParts.forEach(([xa, xb]) => {
    const n = Math.max(2, Math.round((xb - xa) / 11));
    const segW = (xb - xa) / n + 0.3;
    const roadGeo = new THREE.BoxGeometry(segW, 0.45, 6.4);
    const parapetGeo = new THREE.BoxGeometry(segW, 0.95, 0.45);
    for (let i = 0; i < n; i++) {
      const x = xa + (i + 0.5) * (xb - xa) / n;
      const roadSeg = addArchSegment(main, roadGeo, MAT.concreteDark, x);
      roadSeg.position.y = crestY + 0.22;
      const parapet = new THREE.Mesh(parapetGeo, MAT.white);
      parapet.position.set(x, crestY + 0.9, damAxisZ(x) - 3.1);
      parapet.rotation.y = roadSeg.rotation.y;
      main.add(parapet);
    }
  });
  for (let x = xRange[0] + 10; x < xRange[1]; x += 24) {
    if (x > spillStart - 4 && x < spillEnd + 4) continue;
    const z = damAxisZ(x);
    main.add(createCylinder(0.11, 0.14, 5.2, MAT.steelLight, x, crestY + 2.8, z + 2.4, 8));
    main.add(createBox(1.1, 0.22, 0.45, MAT.warning, x + 0.45, crestY + 5.4, z + 2.4));
  }
  // 坝面排水廊道与检修踏步
  for (let x = xRange[0] + 12; x < xRange[1] - 6; x += 18) {
    const z = damAxisZ(x);
    main.add(createBox(0.9, 1.5, 0.5, MAT.dark, x, crestY - 6.2, z + 6.4));
  }
  tagPickable(main, 'dam-main');
  pickables.push(main);

  // 溢流堰闸墩、启闭机排架与交通桥
  const piers = new THREE.Group();
  for (let i = 0; i <= spillway.bays; i++) {
    const x = spillStart + i * bw;
    const z = damAxisZ(x);
    piers.add(createBox(2.1, crestY - weirY + 1.6, 8.2, MAT.concrete, x, (crestY + weirY + 1.6) / 2, z - 0.4));
    piers.add(createBox(2.5, 0.55, 8.8, MAT.concreteDark, x, crestY + 1.8, z - 0.4));
  }
  piers.add(createBox(spillway.bays * bw + 4, 0.6, 5.2, MAT.concreteDark, spillway.centerX, crestY + 1.9, damAxisZ(spillway.centerX) - 2.4));
  tagPickable(piers, 'dam-main');
  pickables.push(piers);

  // 五孔溢流表孔：弧形钢闸门（可逐孔启闭）+ 阶梯泄流水舌
  for (let i = 0; i < spillway.bays; i++) {
    const x = spillStart + (i + 0.5) * bw;
    const z = damAxisZ(x);
    const bay = new THREE.Group();
    const gateMat = MAT.gate.clone();
    const pivot = new THREE.Group();
    pivot.position.set(x, weirY + 2.9, z + 2.8);
    // 弧形面板与支臂
    pivot.add(createBox(bw - 2.4, 4.4, 0.42, gateMat, 0, -2.2, -3.5));
    pivot.add(createBox(bw - 2.4, 0.28, 0.55, MAT.steelLight, 0, -0.15, -3.5));
    pivot.add(createBox(bw - 2.4, 0.28, 0.55, MAT.steelLight, 0, -4.2, -3.5));
    [-bw * 0.32, bw * 0.32].forEach((ax) => {
      const arm = createCylinder(0.16, 0.16, 4.6, MAT.steel, ax, -1.8, -1.6, 8);
      arm.rotation.x = Math.PI / 2 - 0.55;
      pivot.add(arm);
    });
    bay.add(pivot);
    bay.add(createBox(1.5, 1.0, 1.2, MAT.dark, x, crestY + 2.6, z - 1.6));
    bay.add(createCylinder(0.08, 0.08, 3.2, MAT.steelLight, x, crestY + 0.6, z - 1.6, 8));

    // 坝面泄流水舌（自定义顶点沿坝面跌落，剔除视锥裁剪）
    const jetMat = createDamJetMaterial(bw - 3.2, weirY);
    const jet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 22), jetMat);
    jet.position.set(x, 0, z);
    jet.frustumCulled = false;
    jet.renderOrder = 4;
    jet.userData.ignorePick = true;
    bay.add(jet);
    animated.bays.push({ id: `dam-bay-${i + 1}`, pivot, jet, jetMat, gateMat, open: 0.35 });
    tagPickable(bay, `dam-bay-${i + 1}`);
    pickables.push(bay);
    group.add(bay);
  }

  // 两孔坝身底孔：钢管、事故闸门与挑流鼻坎射流
  DAM_CONFIG.bottomOutlets.forEach((x, i) => {
    const z = damAxisZ(x);
    const outlet = new THREE.Group();
    const conduit = createCylinder(1.6, 1.6, 17, MAT.steel, x, 0.5, z + 3.5, 16);
    conduit.rotation.x = Math.PI / 2;
    outlet.add(conduit);
    outlet.add(createBox(3.8, 4.0, 0.7, MAT.concreteDark, x, 0.5, z - 4.6));
    const leaf = createBox(3.2, 3.2, 0.45, MAT.gate.clone(), x, 0.5, z - 4.0);
    outlet.add(leaf);
    outlet.add(createBox(1.0, 1.4, 1.0, MAT.dark, x, 3.4, z - 4.0));
    // 挑流射流：从底孔口向下游消力池抛射的湍流水柱
    const jetMat = createPipeWaterMaterial({ deep: '#0e4b5e', shallow: '#a7eef2', isolate: '#7c5629', repeat: 3 });
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.0, 17, 14, 1, true), jetMat);
    jet.rotation.x = Math.PI / 2 + 0.34;
    jet.position.set(x, -2.35, z + 20);
    jet.userData.ignorePick = true;
    jet.renderOrder = 4;
    outlet.add(jet);
    animated.outlets.push({ id: `dam-outlet-${i + 1}`, leaf, jet, jetMat, open: 0.4 });
    tagPickable(outlet, `dam-outlet-${i + 1}`);
    pickables.push(outlet);
    group.add(outlet);
  });

  // 坝趾消力池与翻花水雾
  const basin = new THREE.Group();
  const basinZ = DAM_CONFIG.z + 26;
  basin.add(createBox(xRange[1] - xRange[0] - 40, 1.2, 22, MAT.concreteDark, DAM_CONFIG.xRange[0] + (xRange[1] - xRange[0]) / 2, -6.2, basinZ));
  basin.add(createBox(xRange[1] - xRange[0] - 40, 2.4, 1.6, MAT.concrete, DAM_CONFIG.xRange[0] + (xRange[1] - xRange[0]) / 2, -5.0, basinZ + 11));
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xdaf3f2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const spray = new THREE.Mesh(new THREE.PlaneGeometry(spillway.bays * bw + 6, 14), sprayMat);
  spray.rotation.x = -Math.PI / 2;
  spray.position.set(spillway.centerX, -5.3, basinZ - 2);
  spray.renderOrder = 5;
  spray.userData.ignorePick = true;
  basin.add(spray);
  animated.sprayMats.push(sprayMat);
  tagPickable(basin, 'dam-main');
  pickables.push(basin);

  // 上游坝面水尺：米级刻度 + 随库水位移动的读数标
  const gauge = new THREE.Group();
  const gx = spillEnd + 14;
  const gz = damAxisZ(gx) - 4.85;
  gauge.add(createBox(1.2, 10.5, 0.25, MAT.white, gx, 10.5, gz));
  for (let y = 6; y <= 15; y += 1) {
    gauge.add(createBox(y % 5 === 0 ? 1.15 : 0.68, 0.12, 0.32,
      y >= 12 ? MAT.warning : MAT.dark, gx - (y % 5 === 0 ? 0 : 0.2), y, gz - 0.1));
  }
  const marker = createBox(1.8, 0.28, 0.5, MAT.gauge, gx, SITE_TOPOLOGY.levels.reservoir, gz - 0.3);
  gauge.add(marker);
  animated.gaugeMarkers.push(marker);
  tagPickable(gauge, 'dam-main');
  pickables.push(gauge);

  group.add(main, piers, basin, gauge);

  return {
    group,
    pickables,
    update(dt, time, condition, states) {
      const isOn = (id) => states?.get(id)?.on !== false;
      const approach = (rate) => Math.min(1, dt * rate);
      const flowSpeed = condition.flowSpeed ?? 1;
      const resLevel = condition.reservoir ?? ((condition.upstream ?? 5.6) + DAM_CONFIG.reservoirOffset);
      const baseOpen = condition.gateOpen ?? 0.48;
      const weirOverflow = Math.max(0, Math.min(1, (resLevel - weirY + 0.6) / 1.6));
      let discharge = 0;

      animated.bays.forEach((bay) => {
        const target = isOn(bay.id) ? Math.max(baseOpen, weirOverflow) : weirOverflow * 0.65;
        bay.open += (target - bay.open) * approach(1.5);
        bay.pivot.rotation.x = bay.open * 0.72;
        bay.gateMat.color.lerp(isOn(bay.id) ? MAT.gate.color : MAT.alarm.color, approach(2.2));
        const su = bay.jetMat.uniforms;
        su.uTime.value = time;
        su.uFlowSpeed.value = flowSpeed;
        su.uOpen.value = bay.open;
        bay.jet.visible = bay.open > 0.04;
        discharge += bay.open;
      });

      animated.outlets.forEach((o) => {
        const target = isOn(o.id) && condition.valvesOpen !== false ? Math.max(0.25, baseOpen) : 0;
        o.open += (target - o.open) * approach(1.7);
        o.leaf.position.y = 0.5 + o.open * 3.0;
        o.jet.visible = o.open > 0.04;
        o.jet.scale.set(0.75 + o.open * 0.35, 0.35 + o.open * 0.75, 1);
        o.jetMat.uniforms.uTime.value = time;
        o.jetMat.uniforms.uFlow.value = isOn(o.id) ? Math.max(0.12, o.open) : 0;
      });

      animated.sprayMats.forEach((m) => {
        m.opacity = Math.min(0.62, (discharge / animated.bays.length) * 0.48 * (0.5 + flowSpeed * 0.3));
      });
      animated.gaugeMarkers.forEach((m) => {
        m.position.y += (resLevel - m.position.y) * approach(2.2);
      });
    }
  };
}
