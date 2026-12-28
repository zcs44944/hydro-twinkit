import * as THREE from 'three';
import { PIPE_MEDIUM_STYLES } from '../../config/visual.config.js';
import { isEntityOn } from '../../domain/schemas.js';
import { APRON_Y, terrainHeight } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import { createPipeWaterMaterial } from '../materials/waterMaterials.js';

/**
 * 管网图层：半透明管壁 + 内部真实感湍流水芯 + 微气泡 + 金属法兰与支墩。
 * 管段过流状态来自 domain 层声明式拓扑 flowGate（经 resolvePipelineFlow 求解），
 * 启停时流速、水色与气泡平滑过渡，阀门手轮与管段同步旋转/变色。
 */

const ISOLATE_COLOR = new THREE.Color(0xc27a2c);
const VALVE_ON_COLOR = new THREE.Color(0xf59e0b);
const VALVE_OFF_COLOR = new THREE.Color(0xd97706);

/** 将折线拐点转为二次贝塞尔圆角，生成连续平顺的真实弯管 */
function buildCurve(points, radius = 0.6) {
  const path = new THREE.CurvePath();
  const verts = points.map((p) => new THREE.Vector3(...p));
  if (verts.length < 2) return path;
  let cursor = verts[0].clone();
  for (let i = 1; i < verts.length - 1; i++) {
    const prev = verts[i - 1], curr = verts[i], next = verts[i + 1];
    const dIn = curr.clone().sub(prev), dOut = next.clone().sub(curr);
    const rIn = Math.min(radius * 2.6, dIn.length() * 0.35);
    const rOut = Math.min(radius * 2.6, dOut.length() * 0.35);
    const a = curr.clone().addScaledVector(dIn.normalize(), -rIn);
    const b = curr.clone().addScaledVector(dOut.normalize(), rOut);
    if (cursor.distanceTo(a) > 0.01) path.add(new THREE.LineCurve3(cursor, a));
    path.add(new THREE.QuadraticBezierCurve3(a, curr, b));
    cursor = b;
  }
  const end = verts[verts.length - 1];
  if (cursor.distanceTo(end) > 0.01) path.add(new THREE.LineCurve3(cursor, end));
  return path;
}

function createFacilityNodes(group, MAT, animated) {
  const pickables = [];
  const add = (obj, id) => { tagPickable(obj, id); pickables.push(obj); group.add(obj); };

  const valves = [
    { id: 'valve-a', x: -50, y: 7.6, z: 42, r: 0.95 },
    { id: 'valve-b', x: -46, y: 7.6, z: 26, r: 0.85 },
    { id: 'valve-c', x: -46, y: 7.6, z: 40, r: 1.05 },
    { id: 'valve-d', x: -74, y: 7.6, z: 30, r: 0.75 }
  ];
  valves.forEach((v) => {
    const valve = new THREE.Group();
    valve.add(createBox(v.r * 2.6, 0.5, v.r * 2.6, MAT.concreteDark, v.x, APRON_Y + 0.25, v.z));
    valve.add(createCylinder(v.r * 0.65, v.r * 0.65, 1.6, MAT.steel, v.x, v.y + 0.8, v.z));
    valve.add(createBox(v.r * 1.8, 0.22, v.r * 1.8, MAT.trim, v.x, v.y + 1.65, v.z));
    const wheelMat = MAT.warning.clone();
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(v.r * 0.65, 0.09, 8, 18), wheelMat);
    wheel.position.set(v.x, v.y + 2.25, v.z);
    wheel.rotation.x = Math.PI / 2;
    valve.add(wheel);
    valve.add(createCylinder(0.09, 0.09, 0.9, MAT.steelLight, v.x, v.y + 1.9, v.z));
    animated.valves.push({ wheel, wheelMat, id: v.id, open: 1 });
    add(valve, v.id);
  });

  // 检查井井筒抬至管中心高程，使管段清晰插入井体而非悬空终止
  [
    { id: 'well-1', x: -62, z: 30 },
    { id: 'well-2', x: -58, z: 58 },
    { id: 'well-3', x: -38, z: 34 }
  ].forEach((w) => {
    const well = new THREE.Group();
    well.add(createCylinder(1.5, 1.65, 1.8, MAT.concreteDark, w.x, APRON_Y + 0.9, w.z, 16));
    well.add(createCylinder(1.2, 1.2, 0.16, MAT.steel, w.x, APRON_Y + 1.85, w.z, 16));
    well.add(createCylinder(0.12, 0.12, 0.5, MAT.steelLight, w.x, APRON_Y + 2.15, w.z, 8));
    add(well, w.id);
  });

  // 干管终端配水井（中控室前，接管段终点）
  const terminalWell = new THREE.Group();
  terminalWell.add(createCylinder(1.1, 1.25, 1.9, MAT.concreteDark, -76, APRON_Y + 0.95, 66, 16));
  terminalWell.add(createCylinder(0.9, 0.9, 0.14, MAT.steel, -76, APRON_Y + 1.95, 66, 16));
  group.add(terminalWell);

  // 前池排水口喇叭管（接排水总管立管起点）
  const drainIntake = new THREE.Group();
  drainIntake.add(createCylinder(1.0, 0.55, 1.3, MAT.steel, -30, 5.75, 32, 14));
  drainIntake.add(createBox(1.9, 0.12, 1.9, MAT.steelLight, -30, 5.12, 32));
  group.add(drainIntake);

  const fm = new THREE.Group();
  fm.add(createCylinder(0.78, 0.78, 2.2, MAT.steelLight, -38, 7.6, 34, 16));
  fm.add(createBox(0.75, 0.65, 0.5, MAT.darkRoof, -38, 8.9, 34));
  fm.add(createBox(0.35, 0.25, 0.1, MAT.warning, -38, 8.9, 34.28));
  add(fm, 'sensor-flow-main');

  return pickables;
}

export function createPipeNetwork(pipelines = []) {
  const group = new THREE.Group();
  group.name = 'layer-pipes';
  const pickables = [];
  const animated = { segments: [], valves: [] };
  const MAT = {
    concreteDark: new THREE.MeshStandardMaterial({ color: 0xaeb4ae, roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x5c6b74, roughness: 0.5, metalness: 0.65 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0x9aa8ae, roughness: 0.45, metalness: 0.6 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xc2cacb, metalness: 0.65, roughness: 0.38 }),
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x3a1d00, roughness: 0.5 }),
    darkRoof: new THREE.MeshStandardMaterial({ color: 0x3c464d, roughness: 0.8 })
  };

  pipelines.forEach((pipe) => {
    const style = PIPE_MEDIUM_STYLES[pipe.type] || { color: '#3fb8ff', flow: '#9ce8ff' };
    const pts = pipe.points.map((p) => new THREE.Vector3(...p));
    const curve = buildCurve(pipe.points, pipe.radius);
    const length = curve.getLength();
    const segments = Math.max(28, Math.floor(length * 1.6));

    // 半透明管壁：清晰透视水芯，保留轻微金属清漆反光
    const baseColor = new THREE.Color(style.color);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: baseColor.clone(),
      transparent: true,
      opacity: 0.26,
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      depthWrite: false,
      side: THREE.FrontSide
    });
    const shell = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, pipe.radius, 16, false), shellMat);
    shell.renderOrder = 4;
    shell.userData.pipelineId = pipe.id;
    group.add(shell);
    pickables.push(shell);

    // 管内湍流水芯：无箭头贴图，用 GLSL 表现旋流、深浅水色与微气泡
    const deep = baseColor.clone().multiplyScalar(0.42);
    const shallow = new THREE.Color(style.flow).multiplyScalar(0.78);
    const waterMat = createPipeWaterMaterial({
      deep: `#${deep.getHexString()}`,
      shallow: `#${shallow.getHexString()}`,
      isolate: '#855826',
      repeat: Math.max(3, length / 5.5)
    });
    const core = new THREE.Mesh(
      new THREE.TubeGeometry(curve, segments, pipe.radius * 0.74, 14, false),
      waterMat
    );
    core.renderOrder = 3;
    core.userData.ignorePick = true;
    group.add(core);

    // 少量细微气泡，随水流缓慢漂移（替代原先的大箭头锥体）
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: style.flow, transparent: true, opacity: 0.42, depthWrite: false
    });
    const bubbleGeo = new THREE.SphereGeometry(pipe.radius * 0.075, 6, 6);
    const bubbleCount = Math.min(8, Math.max(2, Math.floor(length / 7)));
    const bubbles = [];
    for (let i = 0; i < bubbleCount; i++) {
      const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
      mesh.renderOrder = 5;
      mesh.userData.ignorePick = true;
      group.add(mesh);
      bubbles.push({ mesh, t: (i + 0.3) / bubbleCount, offset: (i % 3 - 1) * pipe.radius * 0.32 });
    }
    animated.segments.push({
      pipe, style, baseColor, shellMat, waterMat, bubbleMat, bubbles, curve, length, flow: 1
    });

    // 混凝土支墩与金属法兰环箍
    for (let d = 6; d < length - 3; d += 13) {
      const p = curve.getPointAt(d / length);
      const ground = Math.min(APRON_Y, terrainHeight(p.x, p.z));
      const h = Math.max(0.6, p.y - ground + 0.35);
      group.add(createBox(pipe.radius * 1.5, h, pipe.radius * 1.5, MAT.concreteDark,
        p.x, p.y - h / 2 - pipe.radius * 0.6, p.z));
    }
    for (let d = 0; d <= length; d += 9) {
      const t = Math.min(1, d / length);
      const isEnd = d === 0 || t === 1;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const flange = new THREE.Mesh(
        new THREE.TorusGeometry(pipe.radius * 1.02, isEnd ? 0.095 : 0.045, 6, 16), MAT.trim
      );
      flange.position.copy(p);
      flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.normalize());
      group.add(flange);
    }

    // 拐点已由圆角弯管连续过渡，仅加金属管箍作为接头标识
    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      let bestT = 0, bestD = Infinity;
      for (let s = 0; s <= 40; s++) {
        const t = s / 40;
        const d = curve.getPointAt(t).distanceToSquared(p);
        if (d < bestD) { bestD = d; bestT = t; }
      }
      const cp = curve.getPointAt(bestT);
      const tan = curve.getTangentAt(bestT).normalize();
      const collar = new THREE.Mesh(new THREE.TorusGeometry(pipe.radius * 1.02, 0.05, 6, 16), MAT.trim);
      collar.position.copy(cp);
      collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      group.add(collar);
    });
  });

  pickables.push(...createFacilityNodes(group, MAT, animated));

  return {
    group,
    pickables,
    update(dt, time, condition, states, flowActive) {
      const valvesOn = condition.valvesOpen !== false;
      const speed = condition.flowSpeed ?? 1;

      animated.segments.forEach((item) => {
        const active = flowActive
          ? flowActive.get(item.pipe.id) === true
          : (isEntityOn(states, item.pipe.id) && valvesOn);
        const targetFlow = active ? Math.min(1, 0.28 + speed * 0.55) : 0;
        // 平滑加减速：关闭后水流逐渐停息，开启后逐渐恢复
        item.flow += (targetFlow - item.flow) * Math.min(1, dt * 2.2);
        item.waterMat.uniforms.uTime.value = time;
        item.waterMat.uniforms.uFlow.value = item.flow;
        item.shellMat.color.lerp(active ? item.baseColor : ISOLATE_COLOR, Math.min(1, dt * 2.8));
        item.shellMat.opacity = 0.22 + item.flow * 0.08;
        item.bubbleMat.opacity = item.flow * 0.42;

        item.bubbles.forEach(({ mesh, t, offset }) => {
          mesh.visible = item.flow > 0.03;
          if (!mesh.visible) return;
          const nt = (t + time * 0.028 * item.flow) % 1;
          mesh.position.copy(item.curve.getPointAt(nt));
          const tan = item.curve.getTangentAt(nt).normalize();
          const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(offset);
          mesh.position.add(side);
        });
      });

      animated.valves.forEach((v) => {
        const target = isEntityOn(states, v.id) && valvesOn ? 1 : 0;
        const prev = v.open;
        v.open += (target - prev) * Math.min(1, dt * 2.8);
        // 手轮只在开合过程中旋转，到位后停住
        v.wheel.rotation.z += (v.open - prev) * Math.PI * 6;
        v.wheelMat.color.lerp(target ? VALVE_ON_COLOR : VALVE_OFF_COLOR, Math.min(1, dt * 3));
        v.wheelMat.emissive.setHex(target ? 0x3a1d00 : 0x8a4100);
      });
    }
  };
}
