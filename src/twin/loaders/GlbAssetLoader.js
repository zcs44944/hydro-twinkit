import { tagPickable } from '../geometry/primitives.js';

/**
 * 外部 glTF / GLB 模型按需加载适配器（二创扩展点）。
 *
 * 当 domain/entities/facilities.data.js 中某设施配置了 modelUrl 时，
 * 本加载器会动态引入 three/addons/loaders/GLTFLoader.js（不配置则不产生额外请求与包体），
 * 自动完成定位、缩放、拾取标记，并隐藏对应的程序化占位几何。
 */
export class GlbAssetLoader {
  constructor(scene, layerRegistry) {
    this.scene = scene;
    this.registry = layerRegistry;
    this.loaderPromise = null;
  }

  async _getLoader() {
    if (!this.loaderPromise) {
      this.loaderPromise = import('three/addons/loaders/GLTFLoader.js')
        .then(({ GLTFLoader }) => new GLTFLoader());
    }
    return this.loaderPromise;
  }

  /**
   * @param {Object} facility 设施数据（需含 id、position、modelUrl）
   * @param {Object} [options] { baseUrl: 模型相对路径基准 }
   * @returns {Promise<Object3D|null>}
   */
  async loadForFacility(facility, { baseUrl = './' } = {}) {
    if (!facility?.modelUrl) return null;
    const loader = await this._getLoader();
    const url = new URL(facility.modelUrl, new URL(baseUrl, window.location.href)).href;
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;

    root.position.set(...facility.position);
    root.scale.setScalar(facility.modelScale ?? 1);
    if (facility.modelRotation) root.rotation.set(...facility.modelRotation);
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    tagPickable(root, facility.id, 'facilityId');

    const existing = this.registry.getEntity(facility.id);
    if (existing && existing.object !== root) existing.object.visible = false;
    this.registry.registerEntity(facility.id, root, 'facility', facility.layer);
    const layerGroup = this.registry.layers.get(facility.layer);
    (layerGroup || this.scene).add(root);
    return root;
  }

  /** 批量加载所有声明了 modelUrl 的设施；失败仅告警，不影响程序化场景 */
  async autoLoad(facilities, options = {}) {
    const tasks = facilities
      .filter((f) => f.modelUrl)
      .map(async (f) => {
        try {
          await this.loadForFacility(f, options);
        } catch (err) {
          console.warn(`[GlbAssetLoader] 加载 ${f.id} 失败：${err.message}`);
        }
      });
    await Promise.all(tasks);
  }
}
