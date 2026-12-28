/**
 * 图层与实体注册中心：统一维护图层显隐、单体显隐与实体查找。
 * UI 状态、射线拾取、选中高亮均从这里读取，避免多份可见性状态不同步。
 */
export class LayerRegistry {
  constructor(definitions = []) {
    this.definitions = definitions;
    this.layers = new Map();
    this.entities = new Map();
    this.states = new Map(definitions.map((l) => [l.id, l.defaultOn ?? true]));
  }

  registerLayer(id, object3D) {
    // labels 等 DOM 图层是普通对象，没有 Three.js 的 userData
    if (object3D?.userData) object3D.userData.layerId = id;
    this.layers.set(id, object3D);
    this.states.set(id, this.states.get(id) ?? true);
    if (object3D) object3D.visible = this.states.get(id);
    return object3D;
  }

  registerEntity(id, object, kind, layerId) {
    this.entities.set(id, { id, object, kind, layerId });
    return object;
  }

  getEntity(id) {
    return this.entities.get(id) || null;
  }

  getPickables() {
    return Array.from(this.entities.values()).map((e) => e.object);
  }

  setLayerVisible(id, visible) {
    if (!this.states.has(id)) return false;
    this.states.set(id, visible);
    const layer = this.layers.get(id);
    if (layer) layer.visible = visible;
    return true;
  }

  setEntityVisible(id, visible) {
    const entity = this.entities.get(id);
    if (!entity) return false;
    entity.object.visible = visible;
    return true;
  }

  applyDefaults() {
    this.definitions.forEach((l) => this.setLayerVisible(l.id, l.defaultOn ?? true));
  }
}
