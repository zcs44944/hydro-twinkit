import * as THREE from 'three';

/** 3D 世界坐标 → 组件容器内屏幕投影标注（不参与射线拾取，随工况与图层显隐更新） */
export class FloatingLabels {
  constructor(container, definitions = [], initialCondition = {}) {
    this.container = container;
    this.visible = true;
    this.condition = initialCondition;
    this.hiddenLayers = new Set();
    this.items = definitions.map((cfg) => {
      const el = document.createElement('div');
      el.className = `float-label float-label--${cfg.kind}`;
      el.innerHTML = '<span class="float-label__dot"></span><span class="float-label__text"></span>';
      container.appendChild(el);
      return {
        cfg,
        el,
        textEl: el.querySelector('.float-label__text'),
        pos: new THREE.Vector3(...cfg.anchor)
      };
    });
  }

  setCondition(condition) {
    this.condition = condition || {};
  }

  setVisible(visible) {
    this.visible = visible;
    this.container.style.display = visible ? '' : 'none';
  }

  setLayerVisible(layerId, visible) {
    if (visible) this.hiddenLayers.delete(layerId);
    else this.hiddenLayers.add(layerId);
  }

  update(camera) {
    if (!this.visible) return;
    const { width, height } = this.container.getBoundingClientRect();
    for (const item of this.items) {
      if (this.hiddenLayers.has(item.cfg.layer)) {
        item.el.style.display = 'none';
        continue;
      }
      const v = item.pos.clone().project(camera);
      if (v.z > 1 || v.z < -1) {
        item.el.style.display = 'none';
        continue;
      }
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      if (x < -80 || x > width + 80 || y < 60 || y > height - 40) {
        item.el.style.display = 'none';
        continue;
      }
      item.el.style.display = '';
      item.el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
      const text = item.cfg.text(this.condition);
      if (item.textEl.textContent !== text) item.textEl.textContent = text;
    }
  }

  dispose() {
    this.items.forEach((item) => item.el.remove());
    this.items = [];
  }
}
