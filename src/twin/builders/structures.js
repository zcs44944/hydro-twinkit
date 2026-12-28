import * as THREE from 'three';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import { APRON_Y } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import {
  createConcreteTexture, createRoofTexture, createWindowTexture, createRevetmentTexture
} from '../materials/textures.js';
import { createChannelWaterMaterial } from '../materials/waterMaterials.js';

/**
 * 水工建筑物构建器：材料库 + 进水渠 + 泵站厂房与机组 + 泄水闸 + 场区节点。
 * 返回统一契约 { group, pickables, update }，新增构件只需增加 buildXxx 并登记 pickables。
 */

function createMaterials() {
  const concreteTex = () => createConcreteTexture(3);
  return {
    concrete: new THREE.MeshStandardMaterial({ map: concreteTex(), color: 0xd8dbd4, roughness: 0.9 }),
    concreteDark: new THREE.MeshStandardMaterial({ map: concreteTex(), color: 0xaeb4ae, roughness: 0.95 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xe8ece8, roughness: 0.85 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x8f9ba1, roughness: 0.7, metalness: 0.25 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x5c6b74, roughness: 0.5, metalness: 0.65 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0x9aa8ae, roughness: 0.45, metalness: 0.6 }),
    roof: new THREE.MeshStandardMaterial({ map: createRoofTexture(4), color: 0xf2f4f0, roughness: 0.6, metalness: 0.15 }),
    darkRoof: new THREE.MeshStandardMaterial({ color: 0x3c464d, roughness: 0.8 }),
    window: new THREE.MeshStandardMaterial({ map: createWindowTexture(7, 2), roughness: 0.32, metalness: 0.25 }),
    gate: new THREE.MeshStandardMaterial({ color: 0x466470, roughness: 0.52, metalness: 0.55 }),
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x000000, roughness: 0.5 }),
    revetment: new THREE.MeshStandardMaterial({ map: createRevetmentTexture(2, 2), roughness: 0.95 })
  };
}

function buildChannels(group, MAT, animated) {
  const pickables = [];
  const { centers } = SITE_TOPOLOGY.channels;
  const len = 84;
  const w = 9.2;
  const floorY = 2.4;
  const wallH = 4.3;

  centers.forEach((cx, idx) => {
    const ch = new THREE.Group();
    ch.add(createBox(w + 2.6, 0.7, len, MAT.concreteDark, cx, floorY - 0.35, 0));
    ch.add(createBox(1.2, wallH, len, MAT.concrete, cx - w / 2 - 0.6, floorY + wallH / 2, 0));
    ch.add(createBox(1.2, wallH, len, MAT.concrete, cx + w / 2 + 0.6, floorY + wallH / 2, 0));
    for (let z = -36; z < 40; z += 12) {
      ch.add(createBox(w, 0.28, 0.6, MAT.concreteDark, cx, floorY + 0.14, z));
    }
    // 渠首检修闸门、启闭机架与拦污栅
    ch.add(createBox(w + 1, 3.4, 0.8, MAT.gate, cx, 4.9, -40));
    ch.add(createBox(0.7, 7.2, 0.7, MAT.steel, cx - w / 2 - 0.8, 7.6, -40));
    ch.add(createBox(0.7, 7.2, 0.7, MAT.steel, cx + w / 2 + 0.8, 7.6, -40));
    ch.add(createBox(w + 2.6, 0.7, 0.9, MAT.steelLight, cx, 11.2, -40));
    for (let i = -3; i <= 3; i++) {
      ch.add(createBox(0.12, 3, 0.12, MAT.steel, cx + i * 1.2, 4.2, -43));
    }
    const waterMat = createChannelWaterMaterial();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, len - 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, 5.05, 0);
    water.renderOrder = 4;
    ch.add(water);
    animated.channelWaters.push(waterMat);

    // 渠顶检修护栏
    const railY = floorY + wallH + 0.5;
    for (let z = -36; z <= 38; z += 6) {
      ch.add(createBox(0.08, 0.9, 0.08, MAT.steelLight, cx - w / 2 - 0.6, railY, z));
      ch.add(createBox(0.08, 0.9, 0.08, MAT.steelLight, cx + w / 2 + 0.6, railY, z));
    }
    ch.add(createBox(0.07, 0.07, len - 2, MAT.steelLight, cx - w / 2 - 0.6, railY + 0.45, 0));
    ch.add(createBox(0.07, 0.07, len - 2, MAT.steelLight, cx + w / 2 + 0.6, railY + 0.45, 0));

    tagPickable(ch, idx === 0 ? 'intake-1' : 'intake-2');
    pickables.push(ch);
    group.add(ch);
  });

  // 跨渠人行桥
  [-12, 24, 36].forEach((z) => {
    const bridge = new THREE.Group();
    bridge.add(createBox(34, 0.45, 2.6, MAT.concrete, -40, 7.35, z));
    for (let x = -56; x <= -24; x += 4) {
      bridge.add(createBox(0.09, 1.05, 0.09, MAT.steelLight, x, 8.05, z - 1.15));
      bridge.add(createBox(0.09, 1.05, 0.09, MAT.steelLight, x, 8.05, z + 1.15));
    }
    bridge.add(createBox(34, 0.08, 0.08, MAT.steelLight, -40, 8.55, z - 1.15));
    bridge.add(createBox(34, 0.08, 0.08, MAT.steelLight, -40, 8.55, z + 1.15));
    group.add(bridge);
  });
  return pickables;
}

function buildPumpStation(group, MAT, animated) {
  const pickables = [];
  const px = -38;
  const py = APRON_Y;
  const pz = 12;
  const pw = 23;
  const pd = 15;

  const ph = new THREE.Group();
  ph.add(createBox(pw, 0.8, pd, MAT.concreteDark, px, py + 0.4, pz));
  for (let x = px - 10; x <= px + 10; x += 5) {
    ph.add(createBox(0.85, 4.2, 0.85, MAT.concrete, x, py + 2.9, pz - pd / 2 + 0.5));
    ph.add(createBox(0.85, 4.2, 0.85, MAT.concrete, x, py + 2.9, pz + pd / 2 - 0.5));
  }
  ph.add(createBox(pw - 0.8, 5.4, pd - 0.8, MAT.wall, px, py + 7.0, pz));
  ph.add(createBox(pw - 0.4, 3.3, 0.18, MAT.window, px, py + 7.4, pz - pd / 2 - 0.04));
  ph.add(createBox(pw - 0.4, 3.3, 0.18, MAT.window, px, py + 7.4, pz + pd / 2 + 0.04));
  ph.add(createBox(0.18, 3.3, pd - 1.4, MAT.window, px - pw / 2 - 0.04, py + 7.4, pz));
  ph.add(createBox(0.18, 3.3, pd - 1.4, MAT.window, px + pw / 2 + 0.04, py + 7.4, pz));
  ph.add(createBox(pw + 0.6, 0.45, pd + 0.6, MAT.trim, px, py + 4.95, pz));

  const halfSpan = pw / 2 + 1.0;
  const rise = 2.8;
  const slopeLen = Math.hypot(halfSpan, rise);
  const slopeAngle = Math.atan2(rise, halfSpan);
  [-1, 1].forEach((side) => {
    const slab = createBox(slopeLen, 0.28, pd + 1.8, MAT.roof,
      px + side * halfSpan / 2, py + 9.7 + rise / 2, pz);
    slab.rotation.z = -side * slopeAngle;
    ph.add(slab);
  });
  for (let z = pz - 5; z <= pz + 5; z += 5) {
    ph.add(createCylinder(0.35, 0.35, 0.9, MAT.steelLight, px, py + 13.0, z, 10));
  }
  // 厂房屋顶检修单轨吊与电动葫芦
  ph.add(createBox(16, 0.35, 0.45, MAT.steel, px, py + 14.2, pz - 3));
  ph.add(createBox(0.4, 1.6, 0.4, MAT.steel, px - 8, py + 13.4, pz - 3));
  ph.add(createBox(0.4, 1.6, 0.4, MAT.steel, px + 8, py + 13.4, pz - 3));
  ph.add(createBox(1.8, 0.7, 1.2, MAT.warning, px + 1, py + 13.85, pz - 3));
  // 检修大门与雨棚、山墙百叶窗
  ph.add(createBox(2.8, 3.2, 0.25, MAT.steel, px + pw / 2 + 0.12, py + 2.1, pz + 4));
  ph.add(createBox(3.6, 0.25, 1.5, MAT.trim, px + pw / 2 + 0.8, py + 3.9, pz + 4));
  for (let z = pz - 5; z <= pz + 5; z += 2.5) {
    ph.add(createBox(0.12, 2.0, 0.5, MAT.steelLight, px - pw / 2 - 0.08, py + 7.6, z));
  }
  // 厂前安全护栏
  for (let x = px - 11; x <= px + 11; x += 2.2) {
    ph.add(createBox(0.08, 1.0, 0.08, MAT.steelLight, x, py + 0.8, pz + pd / 2 + 1.2));
  }
  ph.add(createBox(22.2, 0.08, 0.08, MAT.steelLight, px, py + 1.3, pz + pd / 2 + 1.2));
  // 出水汇流总管（衔接输水干管起点）
  const header = createCylinder(0.58, 0.58, 17, MAT.steel, px, py + 1.35, pz + pd / 2 + 1.4, 16);
  header.rotation.z = Math.PI / 2;
  ph.add(header);
  [-44, -38, -32].forEach((mx) => {
    ph.add(createCylinder(0.34, 0.34, 2.4, MAT.steelLight, mx, py + 1.35, pz + pd / 2 + 0.35, 12));
  });
  tagPickable(ph, 'pump-house');
  pickables.push(ph);
  group.add(ph);

  // 3 台立式轴流泵机组（转子随工况启停）
  [-44, -38, -32].forEach((mx, i) => {
    const unit = new THREE.Group();
    unit.add(createBox(3.4, 0.55, 3.4, MAT.concreteDark, mx, APRON_Y + 0.28, 12));
    unit.add(createCylinder(1.05, 1.05, 2.5, MAT.steel, mx, APRON_Y + 1.8, 12, 18));
    unit.add(createCylinder(0.72, 0.72, 1.2, MAT.steelLight, mx, APRON_Y + 3.5, 12, 18));
    const rotor = new THREE.Group();
    rotor.position.set(mx, APRON_Y + 4.2, 12);
    for (let k = 0; k < 4; k++) {
      const blade = createBox(1.7, 0.08, 0.34, MAT.steelLight);
      blade.rotation.y = (k * Math.PI) / 4;
      rotor.add(blade);
    }
    unit.add(rotor);
    animated.rotors.push({ rotor, index: i });
    tagPickable(unit, `pump-unit-${i + 1}`);
    pickables.push(unit);
    group.add(unit);
  });
  return pickables;
}

function buildSluiceGate(group, MAT, animated) {
  const sluice = new THREE.Group();
  const startX = -6;
  const bayW = 8.2;
  const bays = 10;
  const crestY = 8.5;
  const centerX = startX + (bayW * bays) / 2;

  sluice.add(createBox(bayW * bays + 4, 1.6, 18, MAT.concreteDark, centerX, -1.6, 4));
  for (let x = startX + 3; x < startX + bayW * bays; x += 5.5) {
    sluice.add(createBox(0.8, 1.3, 0.8, MAT.concrete, x, -0.1, 11));
  }
  const alarmGateMat = MAT.gate.clone();
  animated.alarmMeshes.push(alarmGateMat);

  for (let i = 0; i <= bays; i++) {
    const x = startX + i * bayW;
    sluice.add(createBox(1.5, 11.6, 13.5, MAT.concrete, x, 3.1, 0));
    sluice.add(createBox(1.9, 0.5, 14, MAT.trim, x, crestY + 0.35, 0));
    if (i < bays) {
      const gx = x + bayW / 2;
      const gate = createBox(bayW - 1.55, 6.2, 0.65, alarmGateMat, gx, 2.5, 0.6);
      gate.userData.baseY = 2.5;
      // 钢闸门横向加劲梁（随闸门一起升降）
      for (let r = -2; r <= 2; r++) {
        gate.add(createBox(bayW - 1.75, 0.16, 0.14, MAT.steelLight, 0, r * 1.1, 0.38));
      }
      sluice.add(gate);
      animated.gates.push(gate);
      sluice.add(createBox(1.2, 3.2, 1.2, MAT.steel, gx, crestY + 1.9, 0));
      sluice.add(createBox(1.6, 1.0, 1.4, MAT.darkRoof, gx, crestY + 3.8, 0));
      sluice.add(createCylinder(0.12, 0.12, 8, MAT.steelLight, gx, 6.5, 0, 8));
      sluice.add(createBox(0.25, 8.5, 0.3, MAT.steel, gx - bayW / 2 + 0.95, 4.2, -1.2));
    }
    // 闸墩水尺（红白刻度）
    if (i % 2 === 0) {
      sluice.add(createBox(0.36, 6.0, 0.08, MAT.wall, x + 0.78, 3.5, 6.8));
      for (let k = 0; k < 6; k++) {
        sluice.add(createBox(0.36, 0.32, 0.09, MAT.warning, x + 0.78, 1.0 + k, 6.85));
      }
    }
  }
  sluice.add(createBox(bayW * bays + 3, 0.55, 6, MAT.concrete, centerX, crestY + 0.75, -2.8));
  for (let x = startX; x <= startX + bayW * bays + 2; x += 4) {
    sluice.add(createBox(0.1, 1.1, 0.1, MAT.steelLight, x, crestY + 1.55, -5.65));
    sluice.add(createBox(0.1, 1.1, 0.1, MAT.steelLight, x, crestY + 1.55, 0.05));
  }
  sluice.add(createBox(bayW * bays + 3, 0.08, 0.08, MAT.steelLight, centerX, crestY + 2.05, -5.65));
  sluice.add(createBox(bayW * bays + 3, 0.08, 0.08, MAT.steelLight, centerX, crestY + 2.05, 0.05));
  sluice.add(createBox(bayW * bays + 3, 0.06, 0.06, MAT.steelLight, centerX, crestY + 1.1, -5.65));
  sluice.add(createBox(bayW * bays + 3, 0.06, 0.06, MAT.steelLight, centerX, crestY + 1.1, 0.05));
  // 消力池尾坎
  sluice.add(createBox(bayW * bays + 4, 0.8, 1.2, MAT.concreteDark, centerX, 0.1, 13.2));
  sluice.add(createBox(14, 10, 12, MAT.concreteDark, -14, 3.5, 0));

  tagPickable(sluice, 'sluice-gate');
  group.add(sluice);
  return sluice;
}

function buildSiteNodes(group, MAT) {
  const pickables = [];
  group.add(createBox(9.5, 0.3, 88, MAT.concreteDark, -40, APRON_Y - 0.12, -1));
  group.add(createBox(12, 0.3, 88, MAT.concreteDark, -20, APRON_Y - 0.12, -1));
  group.add(createBox(28, 0.3, 10, MAT.concreteDark, -40, APRON_Y - 0.12, 45));
  group.add(createBox(42, 0.9, 1.2, MAT.revetment, -67, APRON_Y + 0.2, 49));

  const mgmt = new THREE.Group();
  const mx = -76;
  const my = APRON_Y;
  const mz = 76;
  mgmt.add(createBox(20, 0.5, 13, MAT.concreteDark, mx, my + 0.25, mz));
  mgmt.add(createBox(19, 6.2, 12, MAT.wall, mx, my + 3.6, mz));
  mgmt.add(createBox(19.4, 2.4, 0.16, MAT.window, mx, my + 4.2, mz - 6.08));
  mgmt.add(createBox(0.16, 2.4, 11, MAT.window, mx + 9.58, my + 4.2, mz));
  mgmt.add(createBox(21, 0.45, 14, MAT.darkRoof, mx, my + 6.9, mz));
  mgmt.add(createBox(2.2, 2.8, 2.2, MAT.concrete, mx + 7.5, my + 8.5, mz + 3));
  // 屋顶空调外机与室外主变、进线构架
  mgmt.add(createBox(2.0, 0.8, 1.2, MAT.steelLight, mx - 5, my + 7.5, mz - 2));
  mgmt.add(createBox(2.0, 0.8, 1.2, MAT.steelLight, mx - 2, my + 7.5, mz - 2));
  [-82, -70].forEach((tx) => {
    mgmt.add(createBox(2.4, 2.2, 2.0, MAT.steel, tx, my + 1.35, mz + 11));
    mgmt.add(createCylinder(0.22, 0.22, 0.9, MAT.steelLight, tx - 0.7, my + 2.9, mz + 11, 8));
    mgmt.add(createCylinder(0.22, 0.22, 0.9, MAT.steelLight, tx + 0.7, my + 2.9, mz + 11, 8));
  });
  tagPickable(mgmt, 'management');
  pickables.push(mgmt);
  group.add(mgmt);

  [-50, -30].forEach((vx, i) => {
    const valve = new THREE.Group();
    const vz = -20;
    valve.add(createBox(3.2, 0.6, 3.2, MAT.concreteDark, vx, APRON_Y + 0.3, vz));
    valve.add(createCylinder(0.8, 0.8, 1.5, MAT.steel, vx, APRON_Y + 1.3, vz));
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 8, 20), MAT.warning);
    wheel.position.set(vx, APRON_Y + 2.35, vz);
    wheel.rotation.x = Math.PI / 2;
    valve.add(wheel);
    valve.add(createCylinder(0.1, 0.1, 0.9, MAT.steelLight, vx, APRON_Y + 2.0, vz));
    tagPickable(valve, i === 0 ? 'valve-a' : 'valve-b');
    pickables.push(valve);
    group.add(valve);
  });

  [[-62, 30], [-58, 58]].forEach(([wx, wz], i) => {
    const well = new THREE.Group();
    well.add(createCylinder(1.5, 1.6, 0.9, MAT.concreteDark, wx, APRON_Y + 0.45, wz, 16));
    well.add(createCylinder(1.15, 1.15, 0.14, MAT.steel, wx, APRON_Y + 0.96, wz, 16));
    well.add(createCylinder(0.12, 0.12, 0.5, MAT.steelLight, wx, APRON_Y + 1.25, wz, 8));
    tagPickable(well, i === 0 ? 'well-1' : 'well-2');
    pickables.push(well);
    group.add(well);
  });

  for (let x = -84; x <= 16; x += 16) {
    group.add(createCylinder(0.12, 0.16, 6.5, MAT.steelLight, x, APRON_Y + 3.25, 46, 8));
    group.add(createBox(1.6, 0.14, 0.5, MAT.steelLight, x, APRON_Y + 6.5, 46));
  }
  return pickables;
}

export function createStructures(initialGateOpen = 0.48) {
  const group = new THREE.Group();
  group.name = 'layer-structures';
  const MAT = createMaterials();
  const animated = { gates: [], rotors: [], channelWaters: [], alarmMeshes: [] };
  const pickables = [
    ...buildChannels(group, MAT, animated),
    ...buildPumpStation(group, MAT, animated),
    buildSluiceGate(group, MAT, animated),
    ...buildSiteNodes(group, MAT)
  ];
  let gateOpenCurrent = initialGateOpen;

  return {
    group,
    pickables,
    update(dt, time, condition) {
      gateOpenCurrent += (condition.gateOpen - gateOpenCurrent) * Math.min(1, dt * 2.2);
      animated.gates.forEach((gate) => {
        gate.position.y = gate.userData.baseY + gateOpenCurrent * 5.4;
      });
      animated.rotors.forEach(({ rotor, index }) => {
        if (index < condition.runningPumps) rotor.rotation.y += dt * (1.5 + condition.flowSpeed * 4.5);
      });
      animated.channelWaters.forEach((mat) => {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uSpeed.value = condition.flowSpeed;
        mat.uniforms.uAlarm.value = condition.alarm ? 1 : 0;
      });
      animated.alarmMeshes.forEach((mat) => {
        mat.emissive.setHex(condition.alarm ? 0x8a4100 : 0x000000);
        mat.emissiveIntensity = condition.alarm ? 0.55 : 0;
      });
    }
  };
}
