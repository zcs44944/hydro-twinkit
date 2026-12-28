import * as THREE from 'three';
import { PIPE_MEDIUM_STYLES } from '../../config/visual.config.js';
import { APRON_Y, terrainHeight } from '../geometry/spatial.js';
import { tagPickable } from '../geometry/primitives.js';
import { createFlowArrowTexture, createGlowTexture } from '../materials/textures.js';

/**
 * 管网图层：管体、流向滚动纹理、移动流向箭头、支墩、法兰与拐点标记。
 * 数据来自 scenario.pipelines，配色来自 config/visual.config.js 中的 PIPE_MEDIUM_STYLES。
 */
export function createPipeNetwork(pipelines = []) {
  const group = new THREE.Group();
  group.name = 'layer-pipes';
  const pickables = [];
  const animated = [];
  const rings = [];
  const glowTex = createGlowTexture();

  pipelines.forEach((pipe) => {
    const style = PIPE_MEDIUM_STYLES[pipe.type];
    const pts = pipe.points.map((p) => new THREE.Vector3(...p));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08);
    const length = curve.getLength();
    const segments = Math.max(40, Math.floor(length * 1.2));

    const baseMat = new THREE.MeshStandardMaterial({
      color: style.color,
      roughness: 0.42,
      metalness: 0.48,
      emissive: new THREE.Color(style.color),
      emissiveIntensity: 0.06
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, pipe.radius, 12, false), baseMat);
    tube.castShadow = true;
    tagPickable(tube, pipe.id, 'pipelineId');
    group.add(tube);
    pickables.push(tube);

    const arrowTex = createFlowArrowTexture(style.flow);
    arrowTex.repeat.set(Math.max(4, Math.floor(length / 6)), 1);
    const flowMat = new THREE.MeshBasicMaterial({
      map: arrowTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const flowTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, segments, pipe.radius * 1.04, 12, false),
      flowMat
    );
    flowTube.renderOrder = 5;
    group.add(flowTube);
    animated.push({ arrowTex, flowMat, baseMat, pipe });

    // 管道支墩（跨越河道时自动延伸为水中墩柱）
    for (let d = 6; d < length - 3; d += 14) {
      const p = curve.getPointAt(d / length);
      const ground = Math.min(APRON_Y, terrainHeight(p.x, p.z));
      const h = Math.max(0.6, p.y - ground + 0.35);
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(pipe.radius * 1.5, h, pipe.radius * 1.5),
        new THREE.MeshStandardMaterial({ color: 0xb6bab3, roughness: 0.95 })
      );
      support.position.set(p.x, p.y - h / 2 - pipe.radius * 0.6, p.z);
      group.add(support);
    }

    // 法兰环
    for (let d = 0; d <= length; d += 12) {
      const t = Math.min(1, d / length);
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const flange = new THREE.Mesh(
        new THREE.TorusGeometry(pipe.radius * 1.12, 0.075, 6, 16),
        new THREE.MeshStandardMaterial({ color: 0xd0d6d6, metalness: 0.6, roughness: 0.4 })
      );
      flange.position.copy(p);
      flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.normalize());
      group.add(flange);
    }

    // 移动流向箭头
    const arrowCount = Math.max(3, Math.floor(length / 12));
    const arrowMat = new THREE.MeshBasicMaterial({ color: style.flow, transparent: true, opacity: 0.62 });
    const arrowGeo = new THREE.ConeGeometry(pipe.radius * 0.42, pipe.radius * 1.15, 8);
    arrowGeo.rotateX(Math.PI / 2);
    const arrows = [];
    for (let i = 0; i < arrowCount; i++) {
      const arrow = new THREE.Mesh(arrowGeo, arrowMat);
      arrow.renderOrder = 6;
      group.add(arrow);
      arrows.push({ mesh: arrow, t: i / arrowCount });
    }
    animated.push({ arrows, curve, pipe });

    // 拐点 / 节点标识
    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(pipe.radius * 0.72, 10, 10),
        new THREE.MeshBasicMaterial({ color: style.flow })
      );
      marker.position.copy(p);
      group.add(marker);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(pipe.radius * 1.0, pipe.radius * 1.22, 20),
        new THREE.MeshBasicMaterial({ color: style.flow, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.06, p.z);
      group.add(ring);
      rings.push(ring);
    });

    const mid = curve.getPointAt(0.5);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: style.color,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sprite.position.copy(mid);
    sprite.scale.set(4.5, 4.5, 1);
    group.add(sprite);
  });

  return {
    group,
    pickables,
    update(dt, time, condition) {
      const speed = condition.flowSpeed;
      animated.forEach((item) => {
        if (item.arrowTex) {
          item.arrowTex.offset.x -= dt * speed * 0.75;
          item.flowMat.opacity = speed > 0.02 ? Math.min(0.68, 0.24 + speed * 0.22) : 0.04;
          const alarm = condition.alarm && !condition.valvesOpen;
          item.baseMat.emissive.setHex(alarm ? 0xd97706 : PIPE_MEDIUM_STYLES[item.pipe.type].color);
          item.baseMat.emissiveIntensity = alarm ? 0.55 : 0.06;
        }
        if (item.arrows) {
          const visible = speed > 0.02;
          item.arrows.forEach(({ mesh, t }) => {
            mesh.visible = visible;
            if (!visible) return;
            const nt = (t + time * speed * 0.065) % 1;
            mesh.position.copy(item.curve.getPointAt(nt));
            const tan = item.curve.getTangentAt(nt).normalize();
            mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
          });
        }
      });
      rings.forEach((ring, i) => {
        const pulse = 1 + Math.sin(time * 2.4 + i * 0.7) * 0.14;
        ring.scale.setScalar(pulse);
        ring.material.opacity = speed > 0.02 ? 0.45 + Math.sin(time * 2.4 + i) * 0.2 : 0.18;
      });
    }
  };
}
