import * as THREE from 'three';

const HIGHLIGHT_COLOR = 0x22d3ee;
const OUTLINE_COLOR = 0x7df2ff;

/**
 * 场景交互：射线拾取 + 紧贴模型的高亮（自发光 + 边缘轮廓） + 距离/高程测量。
 * 不再使用包裹整组的外接长方体，高亮效果直接贴合被点击的几何表面。
 */
export class SceneInteractions {
  constructor(canvas, camera, { getTargets, onPick, onEmptyClick, onMeasureResult, onMeasureHint } = {}) {
    this.canvas = canvas;
    this.camera = camera;
    this.getTargets = getTargets || (() => []);
    this.onPick = onPick;
    this.onEmptyClick = onEmptyClick;
    this.onMeasureResult = onMeasureResult;
    this.onMeasureHint = onMeasureHint;
    this.raycaster = new THREE.Raycaster();
    this.measureMode = null;
    this.measurePoints = [];
    this.highlighted = [];
    this.highlightMaterialCache = new Map();

    this.measureGroup = new THREE.Group();
    this.measureGroup.name = 'measure-tool';

    this.downX = 0;
    this.downY = 0;
    this._onPointerDown = (e) => { this.downX = e.clientX; this.downY = e.clientY; };
    this._onPointerUp = (e) => {
      if (Math.hypot(e.clientX - this.downX, this.downY - e.clientY) > 5) return;
      this._handleClick(e);
    };
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointerup', this._onPointerUp);
  }

  static isVisibleInTree(object) {
    let node = object;
    while (node) {
      if (node.visible === false) return false;
      node = node.parent;
    }
    return true;
  }

  static isHelper(object) {
    let node = object;
    while (node) {
      if (node.userData?.ignorePick || node.type === 'Points' || node.type === 'LineSegments') return true;
      node = node.parent;
    }
    return false;
  }

  static resolveEntity(object) {
    let node = object;
    while (node) {
      if (node.userData?.facilityId) return { id: node.userData.facilityId, kind: 'facility' };
      if (node.userData?.pipelineId) return { id: node.userData.pipelineId, kind: 'pipeline' };
      node = node.parent;
    }
    return null;
  }

  _raycast(clientX, clientY, targets) {
    const rect = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    return this.raycaster.intersectObjects(targets, true)
      .filter((hit) => SceneInteractions.isVisibleInTree(hit.object) && !SceneInteractions.isHelper(hit.object));
  }

  _handleClick(e) {
    if (this.measureMode) {
      const hits = this._raycast(e.clientX, e.clientY, this.getTargets(true));
      if (hits.length) this.addMeasurePoint(hits[0].point);
      return;
    }
    const hits = this._raycast(e.clientX, e.clientY, this.getTargets(false));
    const hit = hits.find((h) => SceneInteractions.resolveEntity(h.object));
    if (!hit) {
      this.onEmptyClick?.();
      return;
    }
    this.onPick?.({ ...SceneInteractions.resolveEntity(hit.object), point: hit.point });
  }

  /** 复用同一材质的高亮克隆，避免重复克隆显存泄漏 */
  _highlightMaterial(original) {
    if (this.highlightMaterialCache.has(original)) return this.highlightMaterialCache.get(original);
    const clone = original.clone();
    if (clone.emissive) {
      clone.emissive.setHex(HIGHLIGHT_COLOR);
      clone.emissiveIntensity = Math.max(clone.emissiveIntensity || 0, 0.85);
    } else if (clone.color) {
      clone.color.lerp(new THREE.Color(HIGHLIGHT_COLOR), 0.45);
    }
    clone.transparent = true;
    clone.opacity = Math.max(clone.opacity ?? 1, 0.72);
    this.highlightMaterialCache.set(original, clone);
    return clone;
  }

  highlight(object) {
    this.clearHighlight();
    if (!object) return;
    object.traverse((mesh) => {
      if (!mesh.isMesh || mesh.userData.ignorePick || Array.isArray(mesh.material)) return;
      const original = mesh.material;
      const highlighted = this._highlightMaterial(original);
      mesh.material = highlighted;

      // 紧贴几何表面的细轮廓线
      let outline = null;
      if (mesh.geometry) {
        const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
        outline = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
          color: OUTLINE_COLOR, transparent: true, opacity: 0.85, depthWrite: false
        }));
        outline.userData.ignorePick = true;
        outline.renderOrder = 10;
        mesh.add(outline);
      }
      this.highlighted.push({ mesh, original, outline });
    });
  }

  clearHighlight() {
    this.highlighted.forEach(({ mesh, original, outline }) => {
      mesh.material = original;
      if (outline) {
        outline.parent?.remove(outline);
        outline.geometry?.dispose();
        outline.material?.dispose();
      }
    });
    this.highlighted = [];
  }

  setMeasureMode(mode) {
    this.clearMeasure();
    this.measureMode = mode;
    this.onMeasureResult?.(null);
  }

  addMeasurePoint(point) {
    if (!this.measureMode || !point) return;
    this.measurePoints.push(point.clone());
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x38f0ff })
    );
    dot.userData.ignorePick = true;
    dot.position.copy(point);
    this.measureGroup.add(dot);

    if (this.measurePoints.length < 2) {
      this.onMeasureHint?.('请点击第二个测量点');
      return;
    }
    const a = this.measurePoints[this.measurePoints.length - 2];
    const b = this.measurePoints[this.measurePoints.length - 1];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({ color: 0x38f0ff, linewidth: 2 })
    );
    line.userData.ignorePick = true;
    this.measureGroup.add(line);
    this.onMeasureResult?.({
      mode: this.measureMode,
      distance: a.distanceTo(b),
      elevation: Math.abs(a.y - b.y),
      from: a,
      to: b
    });
    this.measurePoints = [];
  }

  clearMeasure() {
    while (this.measureGroup.children.length) {
      const child = this.measureGroup.children.pop();
      child.geometry?.dispose();
      child.material?.dispose();
    }
    this.measurePoints = [];
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.clearHighlight();
    this.highlightMaterialCache.forEach((m) => m.dispose());
    this.highlightMaterialCache.clear();
    this.clearMeasure();
  }
}
