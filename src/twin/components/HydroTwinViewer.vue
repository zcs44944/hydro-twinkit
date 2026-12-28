<template>
  <!--
    可独立复用的三维水利场景组件。
    样式作用在宿主容器内（position: relative），不依赖全屏布局，可直接嵌入任意 Vue 3 页面。
  -->
  <div ref="rootEl" class="hydro-twin-viewer">
    <canvas ref="canvasEl" class="hydro-twin-viewer__canvas"></canvas>
    <div ref="labelsEl" class="hydro-twin-viewer__labels"></div>
    <slot :engine="engine" :condition="conditionSnapshot" />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { TwinEngine } from '../TwinEngine.js';
import { FloatingLabels } from './FloatingLabels.js';

const props = defineProps({
  /** 场景数据：{ facilities, pipelines, conditions, labels, layers, views, defaultConditionId, defaultViewId } */
  scenario: { type: Object, default: () => ({}) },
  /** 渲染参数覆盖：{ renderer, camera, lighting, stats, water, terrain, vegetation, rain } */
  config: { type: Object, default: () => ({}) },
  /** 自定义场景构建器覆盖：{ terrain, vegetation, water, structures, pipelines, rain } */
  builders: { type: Object, default: () => ({}) },
  /** 当前工况 id（支持 v-model:condition） */
  condition: { type: String, default: undefined },
  /** 降雨强度覆盖 [0,1]，null 表示跟随工况 */
  rainOverride: { type: Number, default: null },
  /** 预设视角 id */
  activeView: { type: String, default: undefined },
  /** 图层显隐映射 { [layerId]: boolean } */
  layerVisibility: { type: Object, default: () => ({}) },
  /** 单体显隐映射 { [entityId]: boolean } */
  entityVisibility: { type: Object, default: () => ({}) },
  /** 单体功能启停映射 { [entityId]: boolean } */
  entityStates: { type: Object, default: () => ({}) },
  /** 测量模式：'distance' | 'elevation' | null */
  measureMode: { type: String, default: null }
});

const emit = defineEmits([
  'ready', 'update:condition', 'select', 'stats', 'measure', 'measure-hint', 'error'
]);

const rootEl = ref(null);
const canvasEl = ref(null);
const labelsEl = ref(null);
const engine = ref(null);
const conditionSnapshot = reactive({});

let labels = null;
let activeConditionId = props.condition || props.scenario.defaultConditionId || Object.keys(props.scenario.conditions || {})[0] || 'normal';
let rainValue = props.rainOverride;

function applyCondition(id, rain = rainValue) {
  const conditions = props.scenario.conditions || {};
  const preset = conditions[id] || Object.values(conditions)[0] || {};
  activeConditionId = id;
  const snapshot = { ...preset, rain: rain === null ? preset.rain : rain };
  Object.assign(conditionSnapshot, snapshot);
  engine.value?.setCondition(snapshot);
  labels?.setCondition(snapshot);
  emit('update:condition', id);
}

function applyLayerVisibility(map) {
  Object.entries(map || {}).forEach(([id, on]) => {
    engine.value?.setLayerVisible(id, on);
    labels?.setLayerVisible(id, on);
  });
}

function applyEntityVisibility(map) {
  Object.entries(map || {}).forEach(([id, on]) => {
    engine.value?.setEntityVisible(id, on);
  });
}

onMounted(() => {
  try {
    engine.value = new TwinEngine({
      canvas: canvasEl.value,
      scenario: props.scenario,
      config: props.config,
      builders: props.builders,
      entityStates: props.entityStates,
      callbacks: {
        onSelect: (data) => emit('select', data),
        onStats: (stats) => emit('stats', stats),
        onFrame: (camera, condition) => labels?.update(camera),
        onMeasureResult: (res) => emit('measure', res),
        onMeasureHint: (text) => emit('measure-hint', text)
      }
    });
    labels = new FloatingLabels(labelsEl.value, props.scenario.labels || [], conditionSnapshot);
    applyLayerVisibility(props.layerVisibility);
    applyEntityVisibility(props.entityVisibility);
    engine.value.setEntityStates(props.entityStates);
    applyCondition(activeConditionId, props.rainOverride);
    if (props.activeView) engine.value.flyTo(props.activeView);
    if (props.measureMode) engine.value.setMeasureMode(props.measureMode);
    if (import.meta.env?.DEV) window.__hydroTwinEngine = engine.value;
    emit('ready', engine.value);
  } catch (err) {
    emit('error', err);
    throw err;
  }
});

onUnmounted(() => {
  labels?.dispose();
  engine.value?.dispose();
  engine.value = null;
});

watch(() => props.condition, (id) => {
  if (id && id !== activeConditionId) applyCondition(id);
});
watch(() => props.rainOverride, (rain) => {
  rainValue = rain ?? null;
  applyCondition(activeConditionId, rainValue);
});
watch(() => props.activeView, (key) => { if (key) engine.value?.flyTo(key); });
watch(() => props.layerVisibility, applyLayerVisibility, { deep: true });
watch(() => props.entityVisibility, applyEntityVisibility, { deep: true });
watch(() => props.entityStates, (states) => engine.value?.setEntityStates(states), { deep: true });
watch(() => props.measureMode, (mode) => engine.value?.setMeasureMode(mode));

defineExpose({
  getEngine: () => engine.value,
  getConditionSnapshot: () => ({ ...conditionSnapshot }),
  setCondition: (id, rain = null) => applyCondition(id, rain),
  setRainOverride: (rain) => { rainValue = rain ?? null; applyCondition(activeConditionId, rainValue); },
  flyTo: (key) => engine.value?.flyTo(key),
  focusEntity: (id, kind) => engine.value?.focusEntity(id, kind),
  resetCamera: () => engine.value?.flyTo(props.scenario.defaultViewId || 'overview'),
  setLayerVisible: (id, on) => { engine.value?.setLayerVisible(id, on); labels?.setLayerVisible(id, on); },
  setEntityVisible: (id, on) => engine.value?.setEntityVisible(id, on),
  setEntityState: (id, on) => engine.value?.setEntityState(id, on),
  setMeasureMode: (mode) => engine.value?.setMeasureMode(mode),
  select: (id, kind) => engine.value?.select(id, kind),
  clearSelection: () => engine.value?.clearSelection(),
  loadFacilityModel: (id, options) => engine.value?.loadFacilityModel(id, options)
});
</script>

<style scoped>
.hydro-twin-viewer {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #04172c;
}
.hydro-twin-viewer__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.hydro-twin-viewer__labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}
</style>

<!-- 浮动标注由组件动态创建，样式与组件一起打包，宿主项目无需额外引入 -->
<style>
.float-label {
  position: absolute; top: 0; left: 0; will-change: transform;
  display: flex; align-items: center; gap: 6px;
  padding: 5px 10px 5px 7px;
  background: rgba(5, 28, 50, 0.82);
  border: 1px solid rgba(86, 198, 240, 0.46);
  border-left: 3px solid #4cd8ff;
  border-radius: 2px;
  color: #dff6ff; font-size: 11px; white-space: nowrap;
  box-shadow: 0 4px 16px rgba(2, 14, 30, 0.55), inset 0 0 12px rgba(45, 155, 210, 0.16);
  backdrop-filter: blur(4px);
}
.float-label::after {
  content: ""; position: absolute; left: 50%; top: 100%; width: 1px; height: 20px;
  background: linear-gradient(180deg, rgba(76, 216, 255, 0.8), transparent);
}
.float-label__dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: #4cd8ff; box-shadow: 0 0 8px #4cd8ff;
}
.float-label--flow { border-left-color: #4ce0c0; }
.float-label--flow .float-label__dot { background: #4ce0c0; box-shadow: 0 0 8px #4ce0c0; }
.float-label--pump, .float-label--station { border-left-color: #78d6ff; }
</style>
