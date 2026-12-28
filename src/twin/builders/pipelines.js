import * as THREE from 'three';
import { PIPE_MEDIUM_STYLES } from '../../config/visual.config.js';
import { APRON_Y, terrainHeight } from '../geometry/spatial.js';
import { createBox, createCylinder, tagPickable } from '../geometry/primitives.js';
import { createFlowArrowTexture, createGlowTexture } from '../materials/textures.js';

/**
 * 管网图层：透明管壳 + 内部流动水芯 + 流向粒子 + 支墩法兰 + 独立阀门/检查井/流量计。
 * 每个管段与阀门均可通过 entityStates 独立启停，效果实时反映在管壳颜色与水流上。
 */

function buildCurve(points) {
  const path = new THREE.CurvePath();
  for (let i = 0; i < points.length - 1; i++) {
    path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...points[i + 1])));
  }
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
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(v.r * 0.65, 0.09, 8, 18), MAT.warning);
    wheel.position.set(v.x, v.y + 2.25, v.z);
    wheel.rotation.x = Math.PI / 2;
    valve.add(wheel);
    valve.add(createCylinder(0.09, 0.09, 0.9, MAT.steelLight, v.x, v.y + 1.9, v.z));
    animated.valves.push({ wheel, id: v.id });
    add(valve, v.id);
  });

  [
    { id: 'well-1', x: -62, z: 30 },
    { id: 'well-2', x: -58, z: 58 },
    { id: 'well-3', x: -38, z: 34 }
  ].forEach((w) => {
    const well = new THREE.Group();
    well.add(createCylinder(1.5, 1.6, 0.9, MAT.concreteDark, w.x, APRON_Y + 0.45, w.z, 16));
    well.add(createCylinder(1.15, 1.15, 0.14, MAT.steel, w.x, APRON_Y + 0.96, w.z, 16));
    well.add(createCylinder(0.12, 0.12, 0.5, MAT.steelLight, w.x, APRON_Y + 1.25, w.z, 8));
    add(well, w.id);
  });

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
  const glowTex = createGlowTexture();
  const MAT = {
    concreteDark: new THREE.MeshStandardMaterial({ color: 0xaeb4ae, roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x5c6b74, roughness: 0.5, metalness: 0.65 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0x9aa8ae, roughness: 0.45, metalness: 0.6 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xd0d6d6, metalness: 0.6, roughness: 0.4 }),
    warning: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x3a1d00, roughness: 0.5 }),
    alarm: new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x8a4100, emissiveIntensity: 0.55, roughness: 0.5 }),
    darkRoof: new THREE.MeshStandardMaterial({ color: 0x3c464d, roughness: 0.8 })
  };

  pipelines.forEach((pipe) => {
    const style = PIPE_MEDIUM_STYLES[pipe.type];
    const pts = pipe.points.map((p) => new THREE.Vector3(...p));
    const curve = buildCurve(pipe.points);
    const length = curve.getLength();
    const segments = Math.max(28, Math.floor(length * 1.5));

    // 透明管壳（可透视内部水流）
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: style.color,
      transparent: true,
      opacity: 0.36,
      roughness: 0.14,
      metalness: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const shell = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, pipe.radius, 14, false), shellMat);
    shell.castShadow = true;
    shell.userData.pipelineId = pipe.id;
    group.add(shell);
    pickables.push(shell);

    // 内部流动水芯（滚动流向纹理 + 自发光）
    const arrowTex = createFlowArrowTexture(style.flow);
    arrowTex.repeat.set(Math.max(3, Math.floor(length / 3.2)), 1);
    const coreMat = new THREE.MeshBasicMaterial({
      map: arrowTex,
      color: style.flow,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const core = new THREE.Mesh(
      new THREE.TubeGeometry(curve, segments, pipe.radius * 0.66, 12, false),
      coreMat
    );
    core.renderOrder = 5;
    group.add(core);

    // 管内流向粒子
    const particleCount = Math.max(3, Math.floor(length / 5));
    const particles = [];
    const particleMat = new THREE.MeshBasicMaterial({ color: style.flow, transparent: true, opacity: 0.95 });
    const particleGeo = new THREE.ConeGeometry(pipe.radius * 0.28, pipe.radius * 0.85, 8);
    particleGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < particleCount; i++) {
      const mesh = new THREE.Mesh(particleGeo, particleMat);
      mesh.renderOrder = 6;
      mesh.userData.ignorePick = true;
      group.add(mesh);
      particles.push({ mesh, t: i / particleCount });
    }
    animated.segments.push({ pipe, style, shellMat, coreMat, arrowTex, particles, curve, particleMat, length });

    // 支墩、法兰与拐点弯头
    for (let d = 6; d < length - 3; d += 13) {
      const p = curve.getPointAt(d / length);
      const ground = Math.min(APRON_Y, terrainHeight(p.x, p.z));
      const h = Math.max(0.6, p.y - ground + 0.35);
      group.add(createBox(pipe.radius * 1.5, h, pipe.radius * 1.5, MAT.concreteDark,
        p.x, p.y - h / 2 - pipe.radius * 0.6, p.z));
    }
    for (let d = 0; d <= length; d += 9) {
      const t = Math.min(1, d / length);
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const flange = new THREE.Mesh(new THREE.TorusGeometry(pipe.radius * 1.04, 0.07, 6, 16), MAT.trim);
      flange.position.copy(p);
      flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.normalize());
      group.add(flange);
    }
    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(pipe.radius * 1.04, 12, 10), shellMat);
      elbow.position.copy(p);
      group.add(elbow);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(pipe.radius * 1.05, pipe.radius * 1.28, 20),
        new THREE.MeshBasicMaterial({ color: style.flow, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.06, p.z);
      group.add(ring);
    });

    const mid = curve.getPointAt(0.5);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: style.color, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.position.copy(mid);
    sprite.scale.set(4.0, 4.0, 1);
    group.add(sprite);
  });

  pickables.push(...createFacilityNodes(group, MAT, animated));

  return {
    group,
    pickables,
    update(dt, time, condition, states) {
      const isOn = (id) => states?.get(id)?.on !== false;
      const flowSpeed = condition.flowSpeed;
      animated.segments.forEach((item) => {
        const on = isOn(item.pipe.id) && condition.valvesOpen;
        const speed = on ? flowSpeed : 0;
        const isolated = condition.alarm && !condition.valvesOpen;
        item.arrowTex.offset.x -= dt * speed * 1.1;
        item.coreMat.opacity = speed > 0.02 ? Math.min(0.95, 0.45 + speed * 0.25) : 0.05;
        item.shellMat.color.setHex(!on || isolated ? 0xd97706 : item.style.color);
        item.shellMat.opacity = on ? 0.36 : 0.24;
        item.particleMat.opacity = speed > 0.02 ? 0.95 : 0;
        item.particles.forEach(({ mesh, t }) => {
          mesh.visible = speed > 0.02;
          if (!mesh.visible) return;
          const nt = (t + time * speed * 0.12) % 1;
          mesh.position.copy(item.curve.getPointAt(nt));
          const tan = item.curve.getTangentAt(nt).normalize();
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
        });
      });
      animated.valves.forEach(({ wheel, id }) => {
        const on = isOn(id) && condition.valvesOpen;
        if (on) wheel.rotation.z += dt * 1.2;
        wheel.material = on ? MAT.warning : MAT.alarm;
      });
    }
  };
}
