import * as THREE from 'three';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import { DAM_CONFIG } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import { createConcreteTexture, createRevetmentTexture, createRoofTexture } from '../materials/textures.js';
import { createDamJetMaterial, createPipeWaterMaterial } from '../materials/waterMaterials.js';

/**
 * 三峡式直线混凝土重力坝构建器。
 * 组成：非溢流坝段 / 5 表孔 + 6 深孔 + 3 底孔分层泄洪 / 坝后式电站厂房与 6 台机组 /
 * 6 处坝身进水口 / 右岸双线五级船闸与垂直升船机 / 坝顶门机 / 坝面水尺 / 消力池。
 * 每个功能子组通过 tagPickable 写入 facilityId，供拾取、紧贴高亮与独立启停使用。
 */

function createMaterials() {
  const tex = () => createConcreteTexture(4);
  return {
    concrete: new THREE.MeshStandardMaterial({ map: tex(), color: 0xb6beb8, roughness: 0.92, side: THREE.DoubleSide }),
    concreteDark: new THREE.MeshStandardMaterial({ map: tex(), color: 0x9aa39d, roughness: 0.95 }),
    chute: new THREE.MeshStandardMaterial({ map: createRevetmentTexture(6, 3), color: 0xaab2ac, roughness: 0.94 }),
    roof: new THREE.MeshStandardMaterial({ map: createRoofTexture(5), color: 0xe8ece8, roughness: 0.65, metalness: 0.12 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x53646d, roughness: 0.48, metalness: 0.68 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0x9dadaf, roughness: 0.42, metalness: 0.62 }),
    gate: new THREE.MeshStandardMaterial({ color: 0x3f5d69, roughness: 0.5, metalness: 0.6 }),
    alarm: new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x8a4100, emissiveIntensity: 0.5, roughness: 0.5 }),
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x3a1d00, roughness: 0.5 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x333d44, roughness: 0.82 }),
    pale: new THREE.MeshStandardMaterial({ color: 0xd2d9d4, roughness: 0.78 }),
    gauge: new THREE.MeshBasicMaterial({ color: 0x2ef0ff })
  };
}

/** 梯形重力坝段棱柱：上游竖直、坝顶水平、下游斜坡 */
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

/** 抛物线挑流射流（用于深孔 / 底孔 / 电站尾水） */
function createArcJet(x, yStart, zStart, yEnd, zEnd, radius = 1.15) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x, yStart, zStart),
    new THREE.Vector3(x, (yStart + yEnd) / 2 + 1.2, (zStart + zEnd) / 2),
    new THREE.Vector3(x, yEnd, zEnd)
  );
  const geo = new THREE.TubeGeometry(curve, 18, radius, 12, false);
  const mat = createPipeWaterMaterial({ deep: '#0e4b5e', shallow: '#a7eef2', isolate: '#7c5629', repeat: 3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.ignorePick = true;
  mesh.renderOrder = 4;
  return { mesh, mat };
}

export function createDam() {
  const group = new THREE.Group();
  group.name = 'layer-dam';
  const MAT = createMaterials();
  const animated = {
    surfaceBays: [], deepBays: [], bottomBays: [], turbines: [],
    intakes: [], lockGates: [], lifts: [], cranes: [], gaugeMarkers: [], sprays: []
  };
  const pickables = [];
  const zDam = DAM_CONFIG.z;
  const { crestY, baseY, spillway, powerhouse, navigation, xRange } = DAM_CONFIG;
  const surf = spillway.surface;
  const deep = spillway.deep;
  const bottom = spillway.bottom;

  // ── 1. 重力坝主体（直线坝轴，上游竖直 + 下游 1:0.73 斜坡） ──
  const main = new THREE.Group();
  const fullGeo = buildMonolithGeometry(12.4, baseY, crestY, -4.0, 4.0, 26.0);
  const weirGeo = buildMonolithGeometry(12.4, baseY, surf.weirY, -4.0, 4.0, 26.0);
  const surfStart = surf.xStart - surf.bayWidth / 2;
  const surfEnd = surf.xStart + (surf.count - 0.5) * surf.bayWidth;
  for (let x = xRange[0] + 6; x < xRange[1]; x += 12.0) {
    const segX = Math.min(x, xRange[1] - 6);
    const isWeir = segX > surfStart - 2 && segX < surfEnd + 2;
    const seg = new THREE.Mesh(isWeir ? weirGeo : fullGeo, MAT.concrete);
    seg.position.set(segX, 0, zDam);
    seg.castShadow = true;
    seg.receiveShadow = true;
    main.add(seg);
  }
  // 坝顶公路、上游防浪墙、下游栏杆与路灯（溢流堰段由闸桥贯通）
  const len = xRange[1] - xRange[0];
  const cx = (xRange[0] + xRange[1]) / 2;
  [
    [xRange[0], surfStart],
    [surfEnd, xRange[1]]
  ].forEach(([xa, xb]) => {
    const w = xb - xa;
    const m = (xa + xb) / 2;
    main.add(createBox(w, 0.45, 7.6, MAT.concreteDark, m, crestY + 0.22, zDam));
    main.add(createBox(w, 1.15, 0.6, MAT.pale, m, crestY + 1.0, zDam - 3.8));
    main.add(createBox(w, 0.14, 0.14, MAT.steelLight, m, crestY + 1.25, zDam + 3.7));
    for (let x = xa + 6; x < xb - 2; x += 16) {
      main.add(createBox(0.1, 1.0, 0.1, MAT.steelLight, x, crestY + 0.75, zDam + 3.7));
      main.add(createCylinder(0.09, 0.12, 4.6, MAT.steelLight, x, crestY + 2.5, zDam + 3.2, 8));
      main.add(createBox(0.9, 0.18, 0.35, MAT.warning, x + 0.35, crestY + 4.9, zDam + 3.2));
    }
  });
  // 下游坝面两条水平马道 + 廊道排水孔
  [6.0, -3.0].forEach((y, i) => {
    const zM = 4.0 + ((crestY - y) / (crestY - baseY)) * 22.0;
    main.add(createBox(len - 10, 0.4, 2.4, MAT.concreteDark, cx, y, zM + 0.8));
    main.add(createBox(len - 10, 0.08, 0.08, MAT.steelLight, cx, y + 1.0, zM + 1.9));
    for (let x = xRange[0] + 10; x < xRange[1] - 6; x += 12) {
      main.add(createBox(0.1, 0.9, 0.1, MAT.steelLight, x, y + 0.6, zM + 1.9));
    }
    if (i === 0) for (let x = xRange[0] + 12; x < xRange[1] - 8; x += 14) {
      main.add(createBox(0.85, 1.3, 0.4, MAT.dark, x, y - 2.4, zM + 0.2));
    }
  });
  tagPickable(main, 'dam-main');
  pickables.push(main);

  // ── 2. 表孔溢流坝段：闸墩 + 弧形闸门 + 阶梯泄流水舌 ──
  const surfacePiers = new THREE.Group();
  for (let i = 0; i <= surf.count; i++) {
    const x = surf.xStart - surf.bayWidth / 2 + i * surf.bayWidth;
    surfacePiers.add(createBox(2.0, crestY - surf.weirY + 2.2, 9.0, MAT.concrete,
      x, (crestY + surf.weirY + 2.2) / 2, zDam - 0.2));
    surfacePiers.add(createBox(2.4, 0.5, 9.5, MAT.concreteDark, x, crestY + 2.45, zDam - 0.2));
  }
  const surfCenter = surf.xStart + ((surf.count - 1) * surf.bayWidth) / 2;
  surfacePiers.add(createBox(surf.count * surf.bayWidth + 3, 0.6, 6.4, MAT.concreteDark,
    surfCenter, crestY + 2.5, zDam - 2.6));
  tagPickable(surfacePiers, 'dam-main');
  pickables.push(surfacePiers);

  for (let i = 0; i < surf.count; i++) {
    const x = surf.xStart + i * surf.bayWidth;
    const bay = new THREE.Group();
    const gateMat = MAT.gate.clone();
    const pivot = new THREE.Group();
    pivot.position.set(x, surf.weirY + 2.7, zDam + 2.8);
    pivot.add(createBox(surf.bayWidth - 2.2, 4.2, 0.4, gateMat, 0, -2.1, -3.5));
    pivot.add(createBox(surf.bayWidth - 2.2, 0.26, 0.5, MAT.steelLight, 0, -0.2, -3.5));
    pivot.add(createBox(surf.bayWidth - 2.2, 0.26, 0.5, MAT.steelLight, 0, -4.0, -3.5));
    [-surf.bayWidth * 0.3, surf.bayWidth * 0.3].forEach((ax) => {
      const arm = createCylinder(0.14, 0.14, 4.5, MAT.steel, ax, -1.8, -1.6, 8);
      arm.rotation.x = Math.PI / 2 - 0.55;
      pivot.add(arm);
    });
    bay.add(pivot);
    bay.add(createBox(1.4, 1.0, 1.2, MAT.dark, x, crestY + 3.2, zDam - 1.4));
    bay.add(createCylinder(0.07, 0.07, 3.0, MAT.steelLight, x, crestY + 1.0, zDam - 1.4, 8));
    const jetMat = createDamJetMaterial(surf.bayWidth - 2.8, surf.weirY, x);
    const jet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 22), jetMat);
    jet.position.set(0, 0, zDam);
    jet.frustumCulled = false;
    jet.renderOrder = 4;
    jet.userData.ignorePick = true;
    bay.add(jet);
    animated.surfaceBays.push({ id: `dam-bay-${i + 1}`, pivot, gateMat, jet, jetMat, open: 0.35 });
    tagPickable(bay, `dam-bay-${i + 1}`);
    pickables.push(bay);
    group.add(bay);
  }

  // ── 3. 深孔泄洪坝段（中部）：平板闸门 + 挑流抛物线水舌 ──
  for (let i = 0; i < deep.count; i++) {
    const x = deep.xStart + i * deep.bayWidth;
    const y = deep.centerY;
    const zFace = 4.0 + ((crestY - y) / (crestY - baseY)) * 22.0;
    const hole = new THREE.Group();
    hole.add(createBox(deep.bayWidth - 1.8, deep.height + 0.8, 1.0, MAT.concreteDark, x, y, zDam + zFace - 1.0));
    hole.add(createBox(deep.bayWidth - 2.2, deep.height, 0.3, MAT.dark, x, y, zDam + zFace - 0.35));
    const leafMat = MAT.gate.clone();
    const leaf = createBox(deep.bayWidth - 2.3, deep.height + 0.5, 0.45, leafMat, x, y, zDam + zFace - 0.55);
    hole.add(leaf);
    hole.add(createBox(0.35, 7.5, 0.35, MAT.steel, x - deep.bayWidth / 2 + 1.0, y + 3.8, zDam + zFace - 0.3));
    hole.add(createBox(0.35, 7.5, 0.35, MAT.steel, x + deep.bayWidth / 2 - 1.0, y + 3.8, zDam + zFace - 0.3));
    const { mesh: jet, mat: jetMat } = createArcJet(x, y, zDam + zFace, -5.0, zDam + zFace + 22, 1.05);
    hole.add(jet);
    animated.deepBays.push({ id: `dam-deep-${i + 1}`, leaf, leafMat, baseY: y, jet, jetMat, open: 0.3 });
    tagPickable(hole, `dam-deep-${i + 1}`);
    pickables.push(hole);
    group.add(hole);
  }

  // ── 4. 底孔导流坝段（下部）：事故闸门 + 挑流 ──
  for (let i = 0; i < bottom.count; i++) {
    const x = bottom.xStart + i * bottom.bayWidth;
    const y = bottom.centerY;
    const zFace = 4.0 + ((crestY - y) / (crestY - baseY)) * 22.0;
    const hole = new THREE.Group();
    hole.add(createBox(3.6, bottom.height + 0.7, zFace + 4, MAT.steel, x, y, zDam + (zFace - 4) / 2));
    hole.add(createBox(3.2, bottom.height + 0.4, 0.4, MAT.dark, x, y, zDam + zFace - 0.3));
    const leafMat = MAT.gate.clone();
    const leaf = createBox(3.1, bottom.height + 0.3, 0.4, leafMat, x, y, zDam + zFace - 0.5);
    hole.add(leaf);
    hole.add(createBox(1.0, 1.4, 1.0, MAT.dark, x, y + 3.5, zDam + zFace - 0.3));
    const { mesh: jet, mat: jetMat } = createArcJet(x, y, zDam + zFace, -5.4, zDam + zFace + 20, 0.95);
    hole.add(jet);
    animated.bottomBays.push({ id: `dam-outlet-${i + 1}`, leaf, leafMat, baseY: y, jet, jetMat, open: 0.25 });
    tagPickable(hole, `dam-outlet-${i + 1}`);
    pickables.push(hole);
    group.add(hole);
  }

  // ── 5. 坝后式电站厂房（左岸 4 台 + 右岸 2 台）+ 尾水渠 ──
  const powerhouses = [
    { id: 'dam-powerhouse-left', box: powerhouse.left, count: 4, startX: -86, step: 12 },
    { id: 'dam-powerhouse-right', box: powerhouse.right, count: 2, startX: 56, step: 16 }
  ];
  powerhouses.forEach((ph) => {
    const g = new THREE.Group();
    const { xStart, xEnd } = ph.box;
    const { zStart, zEnd, deckY } = powerhouse;
    const w = xEnd - xStart;
    const d = zEnd - zStart;
    const mx = (xStart + xEnd) / 2;
    const hallDepth = d - 7;
    const hallZ = zStart + hallDepth / 2;
    // 水下混凝土基础：自坝基高程落至厂房平台，消除尾水位以下悬空
    const foundationTop = deckY - 2.0;
    const foundationH = foundationTop - baseY;
    g.add(createBox(w, foundationH, d, MAT.concreteDark, mx, baseY + foundationH / 2, (zStart + zEnd) / 2));
    g.add(createBox(w, 2.0, d, MAT.concreteDark, mx, deckY - 1.0, (zStart + zEnd) / 2));
    // 主厂房封闭段 + 下游敞开式机组段（可直观看到水轮发电机组）
    g.add(createBox(w - 1.2, 7.2, hallDepth - 1.5, MAT.pale, mx, deckY + 3.6, hallZ));
    g.add(createBox(w + 0.8, 0.6, hallDepth + 0.6, MAT.roof, mx, deckY + 7.5, hallZ));
    g.add(createBox(w - 2, 1.8, 0.18, MAT.steel, mx, deckY + 5.2, zStart + hallDepth - 0.6));
    // 尾水平台与尾水渠
    g.add(createBox(w, 0.8, 6, MAT.concrete, mx, deckY - 2.2, zEnd + 3));
    g.add(createBox(w + 2, 1.0, 1.2, MAT.concreteDark, mx, deckY - 3.0, zEnd + 6));
    tagPickable(g, ph.id);
    pickables.push(g);
    group.add(g);
  });

  // 6 台水轮发电机组（可单独启停，转轮旋转 + 尾水涌浪）
  const turbineXs = [-86, -74, -62, -50, 48, 62];
  turbineXs.forEach((x, i) => {
    const unit = new THREE.Group();
    const y = powerhouse.deckY;
    const z = powerhouse.zEnd - 3.5;
    unit.add(createBox(4.2, 0.5, 4.2, MAT.concreteDark, x, y + 0.25, z));
    unit.add(createCylinder(1.7, 1.7, 3.4, MAT.steel, x, y + 2.0, z, 18));
    const rotor = new THREE.Group();
    rotor.position.set(x, y + 4.1, z);
    for (let b = 0; b < 6; b++) {
      const blade = createBox(0.22, 1.5, 0.75, MAT.steelLight, 0, 0, 0);
      blade.position.set(Math.cos(b * Math.PI / 3) * 0.85, 0, Math.sin(b * Math.PI / 3) * 0.85);
      blade.rotation.y = -b * Math.PI / 3;
      rotor.add(blade);
    }
    unit.add(rotor);
    unit.add(createCylinder(0.85, 0.85, 0.6, MAT.warning, x, y + 4.9, z, 14));
    const { mesh: tail, mat: tailMat } = createArcJet(x, y - 2.0, powerhouse.zEnd + 2, -3.4, powerhouse.zEnd + 14, 1.25);
    unit.add(tail);
    animated.turbines.push({ id: `dam-turbine-${i + 1}`, rotor, tail, tailMat, speed: 0 });
    tagPickable(unit, `dam-turbine-${i + 1}`);
    pickables.push(unit);
    group.add(unit);
  });

  // ── 6. 坝身进水口（拦污栅 + 快速闸门，与机组一一对应） ──
  turbineXs.forEach((x, i) => {
    const intake = new THREE.Group();
    const z = zDam - 4.3;
    intake.add(createBox(5.6, 6.2, 0.8, MAT.concreteDark, x, 2.6, z));
    for (let r = -2; r <= 2; r++) {
      intake.add(createBox(0.12, 5.4, 0.18, MAT.steel, x + r * 1.05, 2.6, z - 0.45));
    }
    const gateMat = MAT.gate.clone();
    const gate = createBox(4.6, 5.0, 0.35, gateMat, x, 2.6, z + 0.3);
    intake.add(gate);
    intake.add(createCylinder(0.1, 0.1, 12, MAT.steelLight, x, 9.0, z + 0.3, 8));
    animated.intakes.push({ id: `dam-intake-${i + 1}`, gate, gateMat, baseY: 2.6, open: 0.8 });
    tagPickable(intake, `dam-intake-${i + 1}`);
    pickables.push(intake);
    group.add(intake);
  });

  // ── 7. 右岸双线五级船闸 + 人字闸门 ──
  navigation.lockX.forEach((lx, line) => {
    const lock = new THREE.Group();
    const len = navigation.lockZEnd - navigation.lockZStart;
    const mz = (navigation.lockZStart + navigation.lockZEnd) / 2;
    lock.add(createBox(19, 1.6, len, MAT.concreteDark, lx, 0.8, mz));
    lock.add(createBox(1.8, 11.5, len, MAT.concrete, lx - 8.7, 6.0, mz));
    lock.add(createBox(1.8, 11.5, len, MAT.concrete, lx + 8.7, 6.0, mz));
    // 五级闸室分隔闸首与输水廊道
    for (let s = 0; s <= navigation.stages; s++) {
      const z = navigation.lockZStart + (s / navigation.stages) * len;
      lock.add(createBox(19, 2.0, 2.4, MAT.concrete, lx, 11.2, z));
      lock.add(createBox(2.0, 2.2, 2.8, MAT.dark, lx - 7.4, 12.2, z));
      lock.add(createBox(2.0, 2.2, 2.8, MAT.dark, lx + 7.4, 12.2, z));
    }
    tagPickable(lock, `dam-lock-${line + 1}`);
    pickables.push(lock);
    group.add(lock);

    // 每线 2 组可开合人字闸门
    [0.2, 0.6].forEach((frac, gi) => {
      const z = navigation.lockZStart + frac * len;
      const gateGroup = new THREE.Group();
      [-1, 1].forEach((side) => {
        const leafPivot = new THREE.Group();
        leafPivot.position.set(lx + side * 7.4, 4.0, z);
        const leaf = createBox(7.2, 7.0, 0.5, MAT.gate, -side * 3.5, 0, 0);
        leafPivot.add(leaf);
        gateGroup.add(leafPivot);
        animated.lockGates.push({ id: `dam-lock-gate-${line * 2 + gi + 1}`, pivot: leafPivot, side, open: 0 });
      });
      tagPickable(gateGroup, `dam-lock-gate-${line * 2 + gi + 1}`);
      pickables.push(gateGroup);
      group.add(gateGroup);
    });
  });

  // 垂直升船机：塔柱、顶部机房与可升降承船厢
  const lift = new THREE.Group();
  const lx = navigation.liftX;
  const lz = navigation.liftZ;
  [[-6, -5], [6, -5], [-6, 5], [6, 5]].forEach(([dx, dz]) => {
    lift.add(createBox(1.6, 28, 1.6, MAT.concrete, lx + dx, 14, lz + dz));
  });
  lift.add(createBox(15, 1.6, 13, MAT.roof, lx, 28.5, lz));
  lift.add(createBox(11, 3.4, 9, MAT.pale, lx, 30.5, lz));
  const cabin = createBox(10.5, 2.2, 8.5, MAT.steel, lx, 9.0, lz);
  lift.add(cabin);
  animated.lifts.push({ cabin, y: 9.0 });
  tagPickable(lift, 'dam-shiplift');
  pickables.push(lift);
  group.add(lift);

  // ── 8. 坝顶门机（可启停，沿坝顶轨道移动） ──
  [-64, 62].forEach((x, i) => {
    const crane = new THREE.Group();
    const z = zDam - 0.5;
    crane.add(createBox(5.2, 1.0, 5.6, MAT.warning, x, crestY + 1.0, z));
    crane.add(createBox(3.6, 3.4, 3.6, MAT.steel, x, crestY + 3.2, z));
    crane.add(createBox(1.2, 1.4, 12, MAT.steelLight, x, crestY + 5.4, z + 3.5));
    crane.add(createCylinder(0.06, 0.06, 8, MAT.steelLight, x, crestY + 1.2, z + 7.5, 6));
    crane.add(createBox(0.8, 0.6, 0.8, MAT.dark, x, crestY - 2.8, z + 7.5));
    animated.cranes.push({ id: `dam-crane-${i + 1}`, group: crane, baseX: x, phase: i * Math.PI });
    tagPickable(crane, `dam-crane-${i + 1}`);
    pickables.push(crane);
    group.add(crane);
  });

  // ── 9. 坝趾消力池与翻花水雾 ──
  const basin = new THREE.Group();
  basin.add(createBox(xRange[1] - xRange[0] - 16, 1.2, 24, MAT.concreteDark, cx, -6.2, zDam + 34));
  basin.add(createBox(xRange[1] - xRange[0] - 16, 2.4, 1.6, MAT.concrete, cx, -5.0, zDam + 46));
  const sprayMat = new THREE.MeshBasicMaterial({ color: 0xdaf3f2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const spray = new THREE.Mesh(new THREE.PlaneGeometry(surf.count * surf.bayWidth + 16, 16), sprayMat);
  spray.rotation.x = -Math.PI / 2;
  spray.position.set(surfCenter, -5.3, zDam + 32);
  spray.renderOrder = 5;
  spray.userData.ignorePick = true;
  basin.add(spray);
  animated.sprays.push(sprayMat);
  tagPickable(basin, 'dam-main');
  pickables.push(basin);

  // ── 10. 上游坝面水尺（米级刻度 + 随库水位移动的读数标） ──
  const gauge = new THREE.Group();
  const gx = -48;
  const gz = zDam - 4.25;
  gauge.add(createBox(1.3, 11.0, 0.25, MAT.pale, gx, 10.5, gz));
  for (let y = 6; y <= 15; y += 1) {
    gauge.add(createBox(y % 5 === 0 ? 1.25 : 0.72, 0.12, 0.32,
      y >= 12.5 ? MAT.warning : MAT.dark, gx - (y % 5 === 0 ? 0 : 0.22), y, gz - 0.1));
  }
  const marker = createBox(1.9, 0.28, 0.5, MAT.gauge, gx, SITE_TOPOLOGY.levels.reservoir, gz - 0.3);
  gauge.add(marker);
  animated.gaugeMarkers.push(marker);
  tagPickable(gauge, 'dam-gauge');
  pickables.push(gauge);

  group.add(main, surfacePiers, basin, gauge);

  return {
    group,
    pickables,
    update(dt, time, condition, states) {
      const isOn = (id) => states?.get(id)?.on !== false;
      const approach = (rate) => Math.min(1, dt * rate);
      const flowSpeed = condition.flowSpeed ?? 1;
      const resLevel = condition.reservoir ?? ((condition.upstream ?? 5.6) + 3.4);
      const baseOpen = condition.gateOpen ?? 0.48;
      const weirOverflow = Math.max(0, Math.min(1, (resLevel - surf.weirY + 0.6) / 1.6));
      let discharge = 0;

      // 表孔：弧形闸门旋转 + 阶梯泄流水舌
      animated.surfaceBays.forEach((bay) => {
        const target = isOn(bay.id) ? Math.max(baseOpen, weirOverflow) : weirOverflow * 0.6;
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

      // 深孔 / 底孔：平板闸门升降 + 抛物线挑流射流
      const updateOrifice = (list, weight) => {
        list.forEach((o) => {
          const target = isOn(o.id) && condition.valvesOpen !== false ? Math.max(0.2, baseOpen) : 0;
          o.open += (target - o.open) * approach(1.6);
          o.leaf.position.y = o.baseY + o.open * (weight === 'deep' ? 3.2 : 2.6);
          o.leafMat.color.lerp(isOn(o.id) ? MAT.gate.color : MAT.alarm.color, approach(2.2));
          o.jet.visible = o.open > 0.04;
          o.jetMat.uniforms.uTime.value = time;
          o.jetMat.uniforms.uFlow.value = isOn(o.id) ? Math.max(0.1, o.open) : 0;
        });
      };
      updateOrifice(animated.deepBays, 'deep');
      updateOrifice(animated.bottomBays, 'bottom');

      // 机组：惯性启停 + 尾水涌浪
      const activeTurbines = Math.max(1, Math.round((condition.runningPumps ?? 2) * 6 / 3));
      animated.turbines.forEach((t, i) => {
        const active = isOn(t.id) && condition.valvesOpen !== false && i < activeTurbines;
        const target = active ? 2.0 + flowSpeed * 4.0 : 0;
        t.speed += (target - t.speed) * approach(1.2);
        t.rotor.rotation.y += dt * t.speed;
        t.tail.visible = active;
        t.tailMat.uniforms.uTime.value = time;
        t.tailMat.uniforms.uFlow.value = active ? Math.max(0.15, flowSpeed * 0.5) : 0;
      });

      // 进水口快速闸门
      animated.intakes.forEach((it) => {
        const target = isOn(it.id) && condition.valvesOpen !== false ? 1 : 0;
        it.open += (target - it.open) * approach(1.7);
        it.gate.position.y = it.baseY + it.open * 4.2;
        it.gateMat.color.lerp(target ? MAT.gate.color : MAT.alarm.color, approach(2.2));
      });

      // 船闸人字门开合
      animated.lockGates.forEach((g) => {
        const target = isOn(g.id) ? 0.85 : 0;
        g.open += (target - g.open) * approach(1.2);
        g.pivot.rotation.y = g.side * g.open * 1.15;
      });

      // 升船机承船厢升降
      animated.lifts.forEach((l) => {
        const target = condition.rain > 0.6 ? 18.0 : 9.0;
        l.y += (target - l.y) * approach(0.8);
        l.cabin.position.y = l.y + Math.sin(time * 0.9) * 0.08;
      });

      // 坝顶门机沿轨道缓慢移动
      animated.cranes.forEach((c) => {
        const active = isOn(c.id);
        if (active) c.group.position.x = c.baseX + Math.sin(time * 0.18 + c.phase) * 9.0;
      });

      animated.sprays.forEach((m) => {
        m.opacity = Math.min(0.62, (discharge / animated.surfaceBays.length) * 0.48 * (0.5 + flowSpeed * 0.3));
      });
      animated.gaugeMarkers.forEach((m) => {
        m.position.y += (resLevel - m.position.y) * approach(2.2);
      });
    }
  };
}
