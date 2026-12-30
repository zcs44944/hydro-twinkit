import * as THREE from 'three';
import { SITE_TOPOLOGY } from '../../domain/site.data.js';
import { APRON_Y } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import {
  createConcreteTexture, createRoofTexture, createWindowTexture, createRevetmentTexture
} from '../materials/textures.js';
import { createChannelWaterMaterial, createSpillwayMaterial } from '../materials/waterMaterials.js';

/**
 * 水工建筑物构建器：按可点击单体拆分为独立子组。
 * 每个子组通过 tagPickable 写入 facilityId，供拾取、紧贴高亮、单体显隐与独立启停使用。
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
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x3a1d00, roughness: 0.5 }),
    alarm: new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x8a4100, emissiveIntensity: 0.55, roughness: 0.5 }),
    revetment: new THREE.MeshStandardMaterial({ map: createRevetmentTexture(2, 2), roughness: 0.95 })
  };
}

/** 进水渠 + 渠首检修闸门 + 拦污栅（各为独立可点击单体） */
function buildChannels(group, MAT, animated) {
  const pickables = [];
  const { centers } = SITE_TOPOLOGY.channels;
  const len = 44;
  const chCenterZ = -22;
  const w = 9.2;
  const floorY = 2.4;
  const wallH = APRON_Y - floorY + 0.5;

  centers.forEach((cx, idx) => {
    const ch = new THREE.Group();
    ch.add(createBox(w + 2.6, 0.7, len, MAT.concreteDark, cx, floorY - 0.35, chCenterZ));
    ch.add(createBox(1.2, wallH, len, MAT.concrete, cx - w / 2 - 0.6, floorY + wallH / 2, chCenterZ));
    ch.add(createBox(1.2, wallH, len, MAT.concrete, cx + w / 2 + 0.6, floorY + wallH / 2, chCenterZ));
    for (let z = -36; z <= -4; z += 12) {
      ch.add(createBox(w, 0.28, 0.6, MAT.concreteDark, cx, floorY + 0.14, z));
    }
    const waterMat = createChannelWaterMaterial();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, len - 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, 5.05, chCenterZ);
    water.renderOrder = 4;
    ch.add(water);
    animated.channelWaters.push({ mesh: water, mat: waterMat, index: idx });

    const railY = floorY + wallH + 0.5;
    for (let z = -38; z <= -4; z += 6) {
      ch.add(createBox(0.08, 0.9, 0.08, MAT.steelLight, cx - w / 2 - 0.6, railY, z));
      ch.add(createBox(0.08, 0.9, 0.08, MAT.steelLight, cx + w / 2 + 0.6, railY, z));
    }
    ch.add(createBox(0.07, 0.07, len - 2, MAT.steelLight, cx - w / 2 - 0.6, railY + 0.45, chCenterZ));
    ch.add(createBox(0.07, 0.07, len - 2, MAT.steelLight, cx + w / 2 + 0.6, railY + 0.45, chCenterZ));
    tagPickable(ch, `intake-${idx + 1}`);
    pickables.push(ch);
    group.add(ch);

    // 渠首检修闸门（可独立开合，门叶与螺杆启闭机同步动画）
    const gateGroup = new THREE.Group();
    const gateMat = MAT.gate.clone();
    const gate = createBox(w + 0.8, 3.4, 0.65, gateMat, cx, 4.9, -40);
    gate.userData.baseY = 4.9;
    gateGroup.add(gate);
    gateGroup.add(createBox(0.7, APRON_Y - 4.0, 0.7, MAT.steel, cx - w / 2 - 0.8, 4.0 + (APRON_Y - 4.0) / 2, -40));
    gateGroup.add(createBox(0.7, APRON_Y - 4.0, 0.7, MAT.steel, cx + w / 2 + 0.8, 4.0 + (APRON_Y - 4.0) / 2, -40));
    gateGroup.add(createBox(w + 2.6, 0.7, 0.9, MAT.steelLight, cx, APRON_Y + 0.35, -40));
    gateGroup.add(createBox(1.4, 0.9, 1.0, MAT.darkRoof, cx, APRON_Y + 1.1, -40));
    const stem = createCylinder(0.09, 0.09, APRON_Y - 8.0, MAT.steelLight, cx, (APRON_Y + 8.0) / 2, -40, 8);
    gateGroup.add(stem);
    animated.intakeGates.push({ gate, gateMat, stem, index: idx, open: 1 });
    tagPickable(gateGroup, `intake-gate-${idx + 1}`);
    pickables.push(gateGroup);
    group.add(gateGroup);

    // 拦污栅
    const rack = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      rack.add(createBox(0.12, 3.0, 0.12, MAT.steel, cx + i * 1.2, 4.2, -43));
    }
    rack.add(createBox(w + 0.4, 0.16, 0.16, MAT.steelLight, cx, 5.75, -43));
    rack.add(createBox(w + 0.4, 0.16, 0.16, MAT.steelLight, cx, 2.7, -43));
    tagPickable(rack, `trash-rack-${idx + 1}`);
    pickables.push(rack);
    group.add(rack);
  });

  // 跨渠人行桥（装饰）
  [-30, -14, -2].forEach((z) => {
    const bridge = new THREE.Group();
    bridge.add(createBox(34, 0.45, 2.6, MAT.concrete, -40, APRON_Y + 1.1, z));
    for (let x = -56; x <= -24; x += 4) {
      bridge.add(createBox(0.09, 1.05, 0.09, MAT.steelLight, x, APRON_Y + 1.8, z - 1.15));
      bridge.add(createBox(0.09, 1.05, 0.09, MAT.steelLight, x, APRON_Y + 1.8, z + 1.15));
    }
    bridge.add(createBox(34, 0.08, 0.08, MAT.steelLight, -40, APRON_Y + 2.3, z - 1.15));
    bridge.add(createBox(34, 0.08, 0.08, MAT.steelLight, -40, APRON_Y + 2.3, z + 1.15));
    group.add(bridge);
  });
  return pickables;
}

/** 泵站进水前池（含导流墩与水面） */
function buildForebay(group, MAT, animated) {
  const fb = new THREE.Group();
  // 前池位于进水渠末端、泵房上游侧
  fb.add(createBox(28, 0.8, 4.5, MAT.concreteDark, -40, 2.0, 2.25));
  fb.add(createBox(0.9, APRON_Y - 2.0, 4.5, MAT.concrete, -54.4, 2.0 + (APRON_Y - 2.0) / 2, 2.25));
  fb.add(createBox(0.9, APRON_Y - 2.0, 4.5, MAT.concrete, -25.6, 2.0 + (APRON_Y - 2.0) / 2, 2.25));
  const waterMat = createChannelWaterMaterial('#1b8a9b', '#63d5dc');
  const water = new THREE.Mesh(new THREE.PlaneGeometry(27, 4.0), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(-40, 5.05, 2.25);
  water.renderOrder = 4;
  fb.add(water);
  animated.channelWaters.push({ mesh: water, mat: waterMat, index: -1 });
  tagPickable(fb, 'forebay');
  group.add(fb);
  return fb;
}

/** 主泵房、机组与独立出水口 */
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
  ph.add(createBox(16, 0.35, 0.45, MAT.steel, px, py + 14.2, pz - 3));
  ph.add(createBox(0.4, 1.6, 0.4, MAT.steel, px - 8, py + 13.4, pz - 3));
  ph.add(createBox(0.4, 1.6, 0.4, MAT.steel, px + 8, py + 13.4, pz - 3));
  ph.add(createBox(1.8, 0.7, 1.2, MAT.warning, px + 1, py + 13.85, pz - 3));
  ph.add(createBox(2.8, 3.2, 0.25, MAT.steel, px + pw / 2 + 0.12, py + 2.1, pz + 4));
  ph.add(createBox(3.6, 0.25, 1.5, MAT.trim, px + pw / 2 + 0.8, py + 3.9, pz + 4));
  for (let z = pz - 5; z <= pz + 5; z += 2.5) {
    ph.add(createBox(0.12, 2.0, 0.5, MAT.steelLight, px - pw / 2 - 0.08, py + 7.6, z));
  }
  for (let x = px - 11; x <= px + 11; x += 2.2) {
    ph.add(createBox(0.08, 1.0, 0.08, MAT.steelLight, x, py + 0.8, pz + pd / 2 + 1.2));
  }
  ph.add(createBox(22.2, 0.08, 0.08, MAT.steelLight, px, py + 1.3, pz + pd / 2 + 1.2));
  const header = createCylinder(0.58, 0.58, 17, MAT.steel, px, py + 1.35, pz + pd / 2 + 1.4, 16);
  header.rotation.z = Math.PI / 2;
  ph.add(header);
  tagPickable(ph, 'pump-house');
  pickables.push(ph);
  group.add(ph);

  // 三台水泵机组（独立晶体式机座 + 电机 + 转子）
  [-44, -38, -32].forEach((mx, i) => {
    const unit = new THREE.Group();
    unit.add(createBox(3.4, 0.55, 3.4, MAT.concreteDark, mx, APRON_Y + 0.28, 12));
    unit.add(createCylinder(1.05, 1.05, 2.5, MAT.steel, mx, APRON_Y + 1.8, 12, 18));
    unit.add(createCylinder(0.82, 0.82, 0.35, MAT.trim, mx, APRON_Y + 3.1, 12, 18));
    unit.add(createCylinder(0.72, 0.72, 1.2, MAT.steelLight, mx, APRON_Y + 3.6, 12, 18));
    const rotor = new THREE.Group();
    rotor.position.set(mx, APRON_Y + 4.3, 12);
    for (let k = 0; k < 6; k++) {
      const blade = createBox(1.7, 0.08, 0.3, MAT.steelLight);
      blade.rotation.y = (k * Math.PI) / 6;
      rotor.add(blade);
    }
    unit.add(rotor);
    animated.rotors.push({ rotor, index: i, speed: 0 });
    tagPickable(unit, `pump-unit-${i + 1}`);
    pickables.push(unit);
    group.add(unit);
  });

  // 三个独立出水口（弯管 + 液控蝶阀阀板 + 出口拍门 + 手轮 + 电磁流量计）
  [-44, -38, -32].forEach((mx, i) => {
    const outlet = new THREE.Group();
    outlet.add(createCylinder(0.44, 0.44, 3.4, MAT.steel, mx, py + 1.35, 19.2, 14));
    outlet.add(createBox(1.6, 1.6, 1.4, MAT.steel, mx, py + 1.35, 21));
    outlet.add(createBox(1.9, 0.22, 1.7, MAT.trim, mx, py + 2.25, 21));

    // 蝶阀阀板：关闭时垂直封堵管流，开启时绕竖轴转 90° 与水流方向平行
    const discPivot = new THREE.Group();
    discPivot.position.set(mx, py + 1.35, 21);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 18), MAT.steelLight);
    disc.rotation.x = Math.PI / 2;
    discPivot.add(disc);
    outlet.add(discPivot);

    // 出口拍门：随开度绕顶部铰链抬起/落下
    const flapPivot = new THREE.Group();
    flapPivot.position.set(mx, py + 1.95, 21.78);
    flapPivot.add(createBox(0.92, 0.92, 0.08, MAT.gate, 0, -0.46, 0));
    outlet.add(flapPivot);

    const wheelMat = MAT.warning.clone();
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 18), wheelMat);
    wheel.position.set(mx, py + 2.8, 21);
    wheel.rotation.x = Math.PI / 2;
    outlet.add(wheel);
    outlet.add(createCylinder(0.08, 0.08, 0.7, MAT.steelLight, mx, py + 2.45, 21));
    outlet.add(createBox(0.8, 0.9, 0.7, MAT.darkRoof, mx + 1.2, py + 1.35, 20.2));
    animated.outletWheels.push({ wheel, wheelMat, discPivot, flapPivot, index: i, open: 1 });
    tagPickable(outlet, `pump-outlet-${i + 1}`);
    pickables.push(outlet);
    group.add(outlet);
  });
  return pickables;
}

/** 十孔泄水闸：闸室土建、10 个独立闸孔、启闭机房、消力池 */
function buildSluiceGate(group, MAT, animated, initialGateOpen) {
  const pickables = [];
  const startX = -6;
  const bayW = 8.2;
  const bays = 10;
  const crestY = 10.2;
  const centerX = startX + (bayW * bays) / 2;

  // 闸前水面（补足全局水面裁切在闸室上游的空白，随上游水位升降）
  const foreWaterMat = createChannelWaterMaterial('#125466', '#3a93a0');
  const foreWater = new THREE.Mesh(new THREE.PlaneGeometry(bayW * bays + 2, 16), foreWaterMat);
  foreWater.rotation.x = -Math.PI / 2;
  foreWater.position.set(centerX, 5.6, -6.5);
  foreWater.renderOrder = 4;
  group.add(foreWater);
  animated.foreWater = foreWater;
  animated.channelWaters.push({ mesh: foreWater, mat: foreWaterMat, index: -2 });

  // 闸室土建（闸底板、闸墩、水尺，不含闸门与交通桥）
  const civil = new THREE.Group();
  // 闸室整体基础落至开挖河床（-6.4 m），避免混凝土底板悬空
  civil.add(createBox(bayW * bays + 4, 5.6, 18, MAT.concreteDark, centerX, -3.6, 4));
  for (let i = 0; i <= bays; i++) {
    const x = startX + i * bayW;
    civil.add(createBox(1.5, 17.3, 13.5, MAT.concrete, x, 2.25, 0));
    civil.add(createBox(1.9, 0.5, 14, MAT.trim, x, crestY + 0.35, 0));
    if (i % 2 === 0) {
      civil.add(createBox(0.36, 6.0, 0.08, MAT.wall, x + 0.78, 3.5, 6.8));
      for (let k = 0; k < 6; k++) {
        civil.add(createBox(0.36, 0.32, 0.09, MAT.warning, x + 0.78, 1.0 + k, 6.85));
      }
    }
  }
  civil.add(createBox(14, 14.9, 12, MAT.concreteDark, -14, 1.05, 0));
  tagPickable(civil, 'sluice-gate');
  pickables.push(civil);
  group.add(civil);

  // 10 个独立闸孔（闸门 + 加劲梁 + 启闭机架 + 丝杆 + 泄流水舌）
  for (let i = 0; i < bays; i++) {
    const bay = new THREE.Group();
    const gx = startX + i * bayW + bayW / 2;
    const gateMat = MAT.gate.clone();
    const gate = createBox(bayW - 1.55, 7.2, 0.65, gateMat, gx, 2.9, 0.6);
    gate.userData.baseY = 2.9;
    for (let r = -2; r <= 2; r++) {
      gate.add(createBox(bayW - 1.75, 0.16, 0.14, MAT.steelLight, 0, r * 1.1, 0.38));
    }
    bay.add(gate);
    bay.add(createBox(1.2, 3.6, 1.2, MAT.steel, gx, crestY + 2.1, 0));
    bay.add(createBox(1.6, 1.0, 1.4, MAT.darkRoof, gx, crestY + 4.2, 0));
    const rod = createCylinder(0.12, 0.12, 8, MAT.steelLight, gx, 6.5, 0, 8);
    bay.add(rod);
    bay.add(createBox(0.25, 8.5, 0.3, MAT.steel, gx - bayW / 2 + 0.95, 4.2, -1.2));

    // 随闸门开度生成的泄流水舌：开度越大落差与白沫越明显，落底时消失
    const spillwayMat = createSpillwayMaterial(bayW - 2.1);
    const spillway = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 14), spillwayMat);
    spillway.position.set(gx, 0, 0);
    spillway.renderOrder = 6;
    spillway.userData.ignorePick = true;
    bay.add(spillway);

    animated.bays.push({ gate, gateMat, rod, spillway, spillwayMat, index: i + 1, open: initialGateOpen });
    tagPickable(bay, `sluice-bay-${i + 1}`);
    pickables.push(bay);
    group.add(bay);
  }

  // 闸顶交通桥与启闭机房
  const hoist = new THREE.Group();
  hoist.add(createBox(bayW * bays + 3, 0.55, 6, MAT.concrete, centerX, crestY + 0.75, -2.8));
  for (let x = startX; x <= startX + bayW * bays + 2; x += 4) {
    hoist.add(createBox(0.1, 1.1, 0.1, MAT.steelLight, x, crestY + 1.55, -5.65));
    hoist.add(createBox(0.1, 1.1, 0.1, MAT.steelLight, x, crestY + 1.55, 0.05));
  }
  hoist.add(createBox(bayW * bays + 3, 0.08, 0.08, MAT.steelLight, centerX, crestY + 2.05, -5.65));
  hoist.add(createBox(bayW * bays + 3, 0.08, 0.08, MAT.steelLight, centerX, crestY + 2.05, 0.05));
  hoist.add(createBox(bayW * bays + 3, 0.06, 0.06, MAT.steelLight, centerX, crestY + 1.1, -5.65));
  hoist.add(createBox(bayW * bays + 3, 0.06, 0.06, MAT.steelLight, centerX, crestY + 1.1, 0.05));
  hoist.add(createBox(4.0, 2.2, 2.6, MAT.wall, centerX, crestY + 2.1, -4.2));
  hoist.add(createBox(4.4, 0.25, 3.0, MAT.darkRoof, centerX, crestY + 3.3, -4.2));
  tagPickable(hoist, 'hoist-room');
  pickables.push(hoist);
  group.add(hoist);

  // 消力池
  const basin = new THREE.Group();
  basin.add(createBox(bayW * bays + 4, 5.95, 18, MAT.concreteDark, centerX, -3.425, 11));
  for (let x = startX + 3; x < startX + bayW * bays; x += 5.5) {
    basin.add(createBox(0.8, 1.3, 0.8, MAT.concrete, x, -0.1, 11));
  }
  basin.add(createBox(bayW * bays + 4, 0.8, 1.2, MAT.concreteDark, centerX, 0.1, 13.2));
  tagPickable(basin, 'stilling-basin');
  pickables.push(basin);
  group.add(basin);
  return pickables;
}

/** 管理站、中控室、主变与上游水位计 */
function buildSiteNodes(group, MAT) {
  const pickables = [];
  const add = (obj, id) => { tagPickable(obj, id); pickables.push(obj); group.add(obj); };
  const my = APRON_Y;

  const mgmt = new THREE.Group();
  const mx = -76;
  const mz = 76;
  mgmt.add(createBox(20, 0.5, 13, MAT.concreteDark, mx, my + 0.25, mz));
  mgmt.add(createBox(19, 6.2, 12, MAT.wall, mx, my + 3.6, mz));
  mgmt.add(createBox(19.4, 2.4, 0.16, MAT.window, mx, my + 4.2, mz - 6.08));
  mgmt.add(createBox(0.16, 2.4, 11, MAT.window, mx + 9.58, my + 4.2, mz));
  mgmt.add(createBox(21, 0.45, 14, MAT.darkRoof, mx, my + 6.9, mz));
  mgmt.add(createBox(2.2, 2.8, 2.2, MAT.concrete, mx + 7.5, my + 8.5, mz + 3));
  mgmt.add(createBox(2.0, 0.8, 1.2, MAT.steelLight, mx - 5, my + 7.5, mz - 2));
  mgmt.add(createBox(2.0, 0.8, 1.2, MAT.steelLight, mx - 2, my + 7.5, mz - 2));
  add(mgmt, 'management');

  const ctrl = new THREE.Group();
  ctrl.add(createBox(14, 0.4, 8, MAT.concreteDark, mx, my + 0.2, mz - 10));
  ctrl.add(createBox(13.4, 4.6, 7.4, MAT.wall, mx, my + 2.7, mz - 10));
  ctrl.add(createBox(13.8, 1.8, 0.16, MAT.window, mx, my + 3.2, mz - 13.75));
  ctrl.add(createBox(14.6, 0.35, 8.6, MAT.roof, mx, my + 5.2, mz - 10));
  add(ctrl, 'control-room');

  [-82, -70].forEach((tx, i) => {
    const tr = new THREE.Group();
    tr.add(createBox(2.4, 2.2, 2.0, MAT.steel, tx, my + 1.35, mz + 11));
    tr.add(createCylinder(0.22, 0.22, 0.9, MAT.steelLight, tx - 0.7, my + 2.9, mz + 11, 8));
    tr.add(createCylinder(0.22, 0.22, 0.9, MAT.steelLight, tx + 0.7, my + 2.9, mz + 11, 8));
    tr.add(createBox(2.8, 0.25, 2.4, MAT.concreteDark, tx, my + 0.12, mz + 11));
    add(tr, `transformer-${i + 1}`);
  });

  // 上游水位计：建于渠首岸边测井墩上，自河床落基并与平台检修步道相连
  const sensor = new THREE.Group();
  const sx = -25.5;
  const sz = -24;
  sensor.add(createBox(1.9, 12.0, 1.9, MAT.concreteDark, sx, 7.6, sz));
  sensor.add(createBox(2.6, 0.35, 2.6, MAT.concrete, sx, my + 0.15, sz));
  sensor.add(createBox(2.2, 0.3, 2.4, MAT.concreteDark, (sx - 22.5) / 2, my + 0.15, sz));
  sensor.add(createCylinder(0.12, 0.16, 4.2, MAT.steelLight, sx, my + 2.1, sz, 8));
  sensor.add(createBox(0.8, 0.6, 0.6, MAT.darkRoof, sx, my + 4.4, sz));
  sensor.add(createBox(0.3, 0.3, 0.3, MAT.warning, sx, my + 4.9, sz));
  add(sensor, 'sensor-level-up');

  for (let x = -84; x <= 16; x += 16) {
    group.add(createCylinder(0.12, 0.16, 6.5, MAT.steelLight, x, my + 3.25, 46, 8));
    group.add(createBox(1.6, 0.14, 0.5, MAT.steelLight, x, my + 6.5, 46));
  }
  return pickables;
}

export function createStructures(initialGateOpen = 0.48) {
  const group = new THREE.Group();
  group.name = 'layer-structures';
  const MAT = createMaterials();
  const animated = {
    bays: [], intakeGates: [], rotors: [], outletWheels: [], channelWaters: [], alarmMeshes: []
  };
  const pickables = [
    ...buildChannels(group, MAT, animated),
    buildForebay(group, MAT, animated),
    ...buildPumpStation(group, MAT, animated),
    ...buildSluiceGate(group, MAT, animated, initialGateOpen),
    ...buildSiteNodes(group, MAT)
  ];
  const GATE_BASE = MAT.gate.color.clone();
  const WARNING = MAT.warning.color.clone();
  const ALARM = MAT.alarm.color.clone();

  return {
    group,
    pickables,
    update(dt, time, condition, states) {
      const isOn = (id) => states?.get(id)?.on !== false;
      const valvesOn = condition.valvesOpen !== false;
      const approach = (rate) => Math.min(1, dt * rate);
      const flowSpeed = condition.flowSpeed ?? 1;

      // 十孔闸：每孔独立缓动升降，丝杆伸缩、泄流水舌与闸门状态色联动
      const upLevel = condition.upstream ?? 5.6;
      const downLevel = condition.downstream ?? 1.98;
      animated.bays.forEach((bay) => {
        const target = isOn(`sluice-bay-${bay.index}`) ? (condition.gateOpen ?? 0.48) : 0;
        bay.open += (target - bay.open) * approach(1.9);
        // 门叶上提式开合：关闭时落底封孔，开启时抬升露出过流孔口
        bay.gate.position.y = bay.gate.userData.baseY + bay.open * 6.6;
        bay.rod.scale.y = Math.max(0.22, 1 - bay.open * 0.62);
        bay.rod.position.y = 6.9 + bay.open * 2.9;

        const showJet = bay.open > 0.04 && (upLevel - downLevel) > 0.3;
        bay.spillway.visible = showJet;
        if (showJet) {
          const su = bay.spillwayMat.uniforms;
          su.uTime.value = time;
          su.uFlowSpeed.value = flowSpeed;
          su.uOpen.value = bay.open;
          su.uUpLevel.value = upLevel;
          su.uDownLevel.value = downLevel;
        }
        const closed = bay.open < 0.06;
        bay.gateMat.color.lerp(closed ? ALARM : GATE_BASE, approach(2.4));
        bay.gateMat.emissive.setHex(condition.alarm && closed ? 0x8a4100 : 0x000000);
      });
      if (animated.foreWater) {
        animated.foreWater.position.y += (upLevel - animated.foreWater.position.y) * approach(2.0);
      }

      // 渠首检修闸门：门叶升降 + 螺杆伸缩 + 隔离色渐变
      animated.intakeGates.forEach((g) => {
        const active = isOn(`intake-gate-${g.index + 1}`) && valvesOn;
        const target = active ? 1 : 0;
        g.open += (target - g.open) * approach(1.6);
        g.gate.position.y = g.gate.userData.baseY + g.open * 1.9;
        g.stem.scale.y = 0.55 + g.open * 0.45;
        g.stem.position.y = 6.2 + g.open * 2.0;
        g.gateMat.color.lerp(active ? GATE_BASE : ALARM, approach(2.6));
        g.gateMat.emissive.setHex(active ? 0x000000 : 0x4a2200);
      });

      // 水泵转子：带转动惯量的平滑启停
      animated.rotors.forEach((r) => {
        const active = isOn(`pump-unit-${r.index + 1}`) && r.index < (condition.runningPumps ?? 0);
        const target = active ? 1.5 + flowSpeed * 4.5 : 0;
        r.speed += (target - r.speed) * approach(1.5);
        r.rotor.rotation.y += dt * r.speed;
      });

      // 出水口：液控蝶阀阀板旋转 + 拍门抬起/落下 + 手轮随动
      animated.outletWheels.forEach((o) => {
        const active = isOn(`pump-outlet-${o.index + 1}`) && valvesOn;
        const target = active ? 1 : 0;
        const prev = o.open;
        o.open += (target - prev) * approach(1.8);
        o.discPivot.rotation.y = o.open * (Math.PI / 2);
        o.flapPivot.rotation.x = -o.open * 1.02;
        o.wheel.rotation.z += (o.open - prev) * Math.PI * 5;
        o.wheelMat.color.lerp(active ? WARNING : ALARM, approach(2.6));
        o.wheelMat.emissive.setHex(active ? 0x3a1d00 : 0x8a4100);
      });

      // 渠道水面：门关闭后渐停，避免瞬间静止
      animated.channelWaters.forEach((c) => {
        const active = c.index < 0 || (isOn(`intake-gate-${c.index + 1}`) && valvesOn);
        const u = c.mat.uniforms;
        u.uTime.value = time;
        const targetSpeed = active ? flowSpeed : 0;
        u.uSpeed.value += (targetSpeed - u.uSpeed.value) * approach(1.8);
        const targetAlarm = condition.alarm ? 1 : 0;
        u.uAlarm.value += (targetAlarm - u.uAlarm.value) * approach(2.5);
        // 进水渠与前池水面随渠首工况水位同步涨落
        if (c.mesh && c.index >= -1) {
          c.mesh.position.y += (upLevel - c.mesh.position.y) * approach(2.0);
        }
      });

      animated.alarmMeshes.forEach((mat) => {
        mat.emissive.setHex(condition.alarm ? 0x8a4100 : 0x000000);
        mat.emissiveIntensity = condition.alarm ? 0.55 : 0;
      });
    }
  };
}
