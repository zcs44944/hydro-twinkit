import * as THREE from 'three';

/**
 * 场景交互：射线拾取 + 选中高亮 + 距离/高程测量。
 * 向上遍历父链识别 facilityId / pipelineId，兼容嵌套构件与外部 glb 模型。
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

    this.selectionBox = new THREE.BoxHelper(new THREE.Object3D(), 0x3fe0ff);
    this.selectionBox.visible = false;
    this.selectionBox.material.transparent = true;
    this.selectionBox.material.opacity = 0.9;

    this.measureGroup = new THREE.Group();
    this.measureGroup.name = 'measure-tool';

    this.downX = 0;
    this.downY = 0;
    this._onPointerDown = (e) => { this.downX = e.clientX; this.downY = e.clientY; };
    this._onPointerUp = (e) => {
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) return;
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

  static isHelper(object, selectionBox) {
    let node = object;
    while (node) {
      if (node === selectionBox || node.userData?.ignorePick || node.type === 'Points') return true;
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
    // Raycaster 不会自动过滤 invisible 对象，需手动按图层/单体显隐过滤
    return this.raycaster.intersectObjects(targets, true)
      .filter((hit) => SceneInteractions.isVisibleInTree(hit.object));
  }

  _handleClick(e) {
    if (this.measureMode) {
      const hits = this._raycast(e.clientX, e.clientY, this.getTargets(true));
      const hit = hits.find((h) => !SceneInteractions.isHelper(h.object, this.selectionBox));
      if (hit) this.addMeasurePoint(hit.point);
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

  highlight(object) {
    if (!object) { this.selectionBox.visible = false; return; }
    this.selectionBox.setFromObject(object);
    this.selectionBox.visible = true;
  }

  clearHighlight() {
    this.selectionBox.visible = false;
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
    this.selectionBox.geometry?.dispose();
    this.selectionBox.material?.dispose();
    this.clearMeasure();
  }
}
