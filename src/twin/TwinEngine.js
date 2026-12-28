import { SceneRuntime } from './core/SceneRuntime.js';
import { LayerRegistry } from './core/LayerRegistry.js';
import { SceneInteractions } from './core/Interactions.js';
import { createTerrain, createVegetation } from './builders/terrain.js';
import { createRainSystem } from './builders/rain.js';
import { createWaterBodies } from './builders/water.js';
import { createStructures } from './builders/structures.js';
import { createPipeNetwork } from './builders/pipelines.js';
import { disposeGroup } from './geometry/primitives.js';
import { GlbAssetLoader } from './loaders/GlbAssetLoader.js';

/**
 * 三维引擎门面（Facade）——可独立用于任意 Vue / 原生 JS 项目。
 *
 * 通过 scenario 注入领域数据，通过 config 注入渲染参数，通过 builders 可选替换场景构建器；
 * 与 Vue 无任何依赖，交互结果通过 callbacks 上报。
 */
export class TwinEngine {
  constructor({ canvas, scenario = {}, config = {}, builders = {}, callbacks = {} }) {
    this.canvas = canvas;
    this.scenario = scenario;
    this.callbacks = callbacks;
    this.views = scenario.views || {};

    const conditions = scenario.conditions || {};
    const initialId = scenario.defaultConditionId || Object.keys(conditions)[0];
    this.condition = { ...(conditions[initialId] || {}) };

    this.runtime = new SceneRuntime(canvas, {
      config,
      onStats: (stats) => callbacks.onStats?.(stats),
      onFrame: (camera) => callbacks.onFrame?.(camera, this.condition)
    });
    this.registry = new LayerRegistry(scenario.layers || []);
    this._initWorld(builders, scenario.facilities || [], scenario.pipelines || [], this.condition);
    this._initInteractions();

    this.glbLoader = new GlbAssetLoader(this.runtime.scene, this.registry);
    const defaultViewId = scenario.defaultViewId || 'overview';
    const startView = this.views[defaultViewId] || Object.values(this.views)[0];
    this.runtime.start(startView, (dt, elapsed) => this._update(dt, elapsed));
    this.glbLoader.autoLoad(scenario.facilities || []);
  }

  _initWorld(builders, facilities, pipelines, condition) {
    const { scene } = this.runtime;
    this.terrain = (builders.terrain || createTerrain)();
    this.vegetation = (builders.vegetation || createVegetation)();
    this.water = (builders.water || createWaterBodies)();
    this.structures = (builders.structures || (() => createStructures(condition.gateOpen ?? 0.48)))();
    this.pipes = (builders.pipelines || createPipeNetwork)(pipelines);
    this.rain = (builders.rain || createRainSystem)();

    this.registry.registerLayer('terrain', this.terrain);
    this.registry.registerLayer('vegetation', this.vegetation);
    this.registry.registerLayer('water', this.water.group);
    this.registry.registerLayer('structures', this.structures.group);
    this.registry.registerLayer('pipes', this.pipes.group);
    this.registry.registerLayer('labels', { visible: true });
    this.registry.applyDefaults();

    [this.terrain, this.vegetation, this.water.group, this.structures.group, this.pipes.group, this.rain.points]
      .forEach((obj) => obj && scene.add(obj));

    this.structures.pickables?.forEach((obj) => {
      this.registry.registerEntity(obj.userData.facilityId, obj, 'facility', 'structures');
    });
    this.pipes.pickables?.forEach((obj) => {
      this.registry.registerEntity(obj.userData.pipelineId, obj, 'pipeline', 'pipes');
    });
  }

  _initInteractions() {
    this.interactions = new SceneInteractions(this.canvas, this.runtime.camera, {
      getTargets: (forMeasure) => forMeasure
        ? [this.terrain, this.structures.group, this.pipes.group, this.water.group]
        : this.registry.getPickables(),
      onPick: ({ id, kind, point }) => this.select(id, kind, point),
      onEmptyClick: () => this.clearSelection(),
      onMeasureResult: (res) => this.callbacks.onMeasureResult?.(res),
      onMeasureHint: (text) => this.callbacks.onMeasureHint?.(text)
    });
    this.runtime.scene.add(this.interactions.selectionBox, this.interactions.measureGroup);
  }

  _update(dt, elapsed) {
    this.water.update?.(elapsed, this.condition);
    this.structures.update?.(dt, elapsed, this.condition);
    this.pipes.update?.(dt, elapsed, this.condition);
    this.rain.update?.(dt, this.condition.rain);
  }

  // ── 高层 API ──────────────────────────────────────────────
  setCondition(condition) {
    this.condition = { ...condition };
  }

  setLayerVisible(id, visible) {
    return this.registry.setLayerVisible(id, visible);
  }

  setEntityVisible(id, visible) {
    return this.registry.setEntityVisible(id, visible);
  }

  select(id, kind, point = null) {
    const entity = this.registry.getEntity(id);
    if (!entity) return false;
    this.interactions.highlight(entity.object);
    this.callbacks.onSelect?.({ id, kind: entity.kind, point });
    return true;
  }

  clearSelection() {
    this.interactions.clearHighlight();
    this.callbacks.onSelect?.(null);
  }

  flyTo(presetKey) {
    return this.runtime.flyTo(this.views[presetKey]);
  }

  setMeasureMode(mode) {
    this.interactions.setMeasureMode(mode);
  }

  loadFacilityModel(facilityId, options = {}) {
    const facility = (this.scenario.facilities || []).find((f) => f.id === facilityId);
    if (!facility) return Promise.resolve(null);
    return this.glbLoader.loadForFacility(facility, options);
  }

  dispose() {
    this.interactions.dispose();
    [this.terrain, this.vegetation, this.water.group, this.structures.group, this.pipes.group, this.rain.points]
      .forEach((obj) => obj && disposeGroup(obj));
    this.runtime.dispose();
  }
}
