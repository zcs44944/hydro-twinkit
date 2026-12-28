import { computed, onUnmounted, reactive, ref } from 'vue';
import {
  SITE_CONFIG, NAV_ITEMS, DEFAULT_NAV_ID, SCENE_CONFIG,
  LAYER_DEFINITIONS, QUICK_FACILITY_TOGGLES, VIEW_PRESETS, DEFAULT_VIEW_ID,
  PIPE_MEDIUM_STYLES, EXTRA_LEGEND_ITEMS
} from '../config/index.js';
import {
  CONDITIONS, DEFAULT_CONDITION_ID, RAIN_PRESETS, WEATHER_PERIODS,
  FACILITIES, PIPELINES, rainRateFromIntensity, weatherLabelFromRate,
  createRainfallSeries, assertDomainData, createDemoScenario,
  getDependentPipelines, resolvePipelineFlow
} from '../domain/index.js';

function nowText() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function rainChartSVG(intensity, period) {
  const bars = createRainfallSeries(intensity, period).map((v, i) => {
    const h = Math.round(v * 58);
    const x = 12 + i * 11.6;
    return `<rect x="${x.toFixed(1)}" y="${(66 - h).toFixed(1)}" width="6.5" height="${h}" rx="1.5" fill="url(#rainGrad)" opacity="${(0.45 + v * 0.55).toFixed(2)}"/>`;
  }).join('');
  return `<svg viewBox="0 0 300 88" class="rain-svg" preserveAspectRatio="none">
    <defs><linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6be3ff"/><stop offset="100%" stop-color="#1c6fa8" stop-opacity="0.35"/>
    </linearGradient></defs>
    <g stroke="rgba(120,190,230,0.14)" stroke-width="1">
      <line x1="8" y1="22" x2="292" y2="22"/><line x1="8" y1="44" x2="292" y2="44"/><line x1="8" y1="66" x2="292" y2="66"/>
    </g>${bars}
    <text x="10" y="82" fill="#7fb6d8" font-size="8">0h</text>
    <text x="140" y="82" fill="#7fb6d8" font-size="8">12h</text>
    <text x="272" y="82" fill="#7fb6d8" font-size="8">24h</text>
  </svg>`;
}

/**
 * 演示看板控制器：维护 UI 状态并把变更下发给可复用组件 HydroTwinViewer。
 * 八个导航项对应八段依次演示的画面；各构件支持独立启停与紧贴高亮。
 */
export function useDashboardController() {
  assertDomainData();
  const viewerRef = ref(null);
  const scenario = createDemoScenario();
  const conditionId = ref(DEFAULT_CONDITION_ID);
  const rainOverride = ref(null);
  const weatherPeriod = ref('today');
  const activePopover = ref(null);
  const activeView = ref(DEFAULT_VIEW_ID);
  const measureMode = ref(null);
  const measureTip = ref('选择测量模式后，点击场景选取两点');
  const selected = ref(null);
  const toastText = ref('');
  const clock = ref(nowText());
  const navActive = ref(DEFAULT_NAV_ID);
  const stats = reactive({ fps: 60, calls: '—', triangles: '—' });
  const layerState = reactive(Object.fromEntries(LAYER_DEFINITIONS.map((l) => [l.id, l.defaultOn])));
  const facilityState = reactive({});
  const entityState = reactive({});
  const leftCollapsed = ref(false);
  const rightCollapsed = ref(false);

  const metrics = computed(() => CONDITIONS[conditionId.value] || CONDITIONS[DEFAULT_CONDITION_ID]);
  const rainIntensity = computed(() => rainOverride.value ?? metrics.value.rain);
  const rainRate = computed(() => rainRateFromIntensity(rainIntensity.value));
  const weatherLabel = computed(() => weatherLabelFromRate(rainRate.value));
  const rainChart = computed(() => rainChartSVG(rainIntensity.value, weatherPeriod.value));
  const activeNavItem = computed(() => NAV_ITEMS.find((n) => n.id === navActive.value) || NAV_ITEMS[0]);
  const tourIndex = computed(() => NAV_ITEMS.findIndex((n) => n.id === navActive.value));
  const unitRows = computed(() => {
    const c = metrics.value;
    return [
      ['水泵启停', `${c.runningPumps} / 3 台运行`, false],
      ['进水检修阀', c.valvesOpen ? '开启' : '关闭隔离', !c.valvesOpen],
      ['闸门平均开度', `${Math.round(c.gateOpen * 100)} %`, false],
      ['排水能力', `${c.flow} m³/s`, false]
    ];
  });

  let toastTimer = null;
  const clockTimer = setInterval(() => { clock.value = nowText(); }, 1000);
  function showToast(msg, duration = 2600) {
    toastText.value = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastText.value = ''; }, duration);
  }
  onUnmounted(() => {
    clearTimeout(toastTimer);
    clearInterval(clockTimer);
  });

  function setCondition(id) {
    if (!CONDITIONS[id]) return;
    conditionId.value = id;
    rainOverride.value = null;
    showToast(`已切换至「${CONDITIONS[id].name}」工况`);
  }
  function setRain(intensity) { rainOverride.value = intensity; }
  function setWeatherPeriod(period) { weatherPeriod.value = period; }
  function setView(key) { activeView.value = key; }
  function resetView() { viewerRef.value?.resetCamera(); activeView.value = DEFAULT_VIEW_ID; }
  function toggleLayer(id) { layerState[id] = !layerState[id]; }
  function toggleFacility(id) { facilityState[id] = facilityState[id] === false; }
  function isEntityOn(id) { return entityState[id] !== false; }
  function toggleEntity(id) {
    entityState[id] = !isEntityOn(id);
    const linked = getDependentPipelines(id, PIPELINES);
    const affected = linked.length ? ` · 联动 ${linked.length} 段管线` : '';
    showToast(`${id}：${isEntityOn(id) ? '已开启' : '已关闭'}${affected}`);
  }
  function resetEntityStates() {
    Object.keys(entityState).forEach((k) => delete entityState[k]);
    showToast('设备启停状态已复位');
  }
  function setMeasureMode(mode) {
    measureMode.value = mode;
    measureTip.value = mode ? '在三维场景中依次点击两个点' : '选择测量模式后，点击场景选取两点';
  }
  function togglePopover(name) { activePopover.value = activePopover.value === name ? null : name; }
  function closePopover() { activePopover.value = null; }
  function pick(id, kind) { viewerRef.value?.select(id, kind); }
  function clearSelection() { selected.value = null; viewerRef.value?.clearSelection(); }
  /** 按实体实际包围盒精准定位；自定义场景无三维对象时回退到 viewId */
  function focusSelected(id, kind) {
    if (id && viewerRef.value?.focusEntity(id, kind)) return;
    const item = id
      ? (FACILITIES.find((f) => f.id === id) || PIPELINES.find((p) => p.id === id))
      : null;
    if (item?.viewId) setView(item.viewId);
  }
  /** 与当前选中构件存在水流联动关系的管段及实时过流状态 */
  const linkedPipelines = computed(() => {
    const sel = selected.value;
    if (!sel) return [];
    const flow = resolvePipelineFlow(PIPELINES, entityState, metrics.value.valvesOpen !== false);
    return getDependentPipelines(sel.id, PIPELINES).map((id) => {
      const pipe = PIPELINES.find((p) => p.id === id);
      return { id, name: pipe?.name || id, on: flow.get(id) === true };
    });
  });
  /** 当前选中实体的实际通水 / 运行状态（含上游拓扑联动） */
  const selectedOn = computed(() => {
    const sel = selected.value;
    if (!sel) return true;
    if (sel.kind === 'pipeline') {
      return resolvePipelineFlow(PIPELINES, entityState, metrics.value.valvesOpen !== false).get(sel.id) === true;
    }
    return isEntityOn(entityState, sel.id);
  });
  function toggleSidebar(side) {
    if (side === 'left') leftCollapsed.value = !leftCollapsed.value;
    else rightCollapsed.value = !rightCollapsed.value;
  }

  /** 导航切换 → 依次播放对应演示画面 */
  function applyDemo(item) {
    if (!item?.demo) return;
    navActive.value = item.id;
    const { view, condition, popover } = item.demo;
    if (view && VIEW_PRESETS[view]) setView(view);
    if (condition && CONDITIONS[condition]) {
      conditionId.value = condition;
      rainOverride.value = null;
    }
    activePopover.value = popover || null;
    showToast(`${item.label} · ${item.demo.title}`);
  }
  function onNav(id) {
    const item = NAV_ITEMS.find((n) => n.id === id);
    if (item && item.id !== navActive.value) applyDemo(item);
  }
  function stepDemo(delta) {
    const next = (tourIndex.value + delta + NAV_ITEMS.length) % NAV_ITEMS.length;
    applyDemo(NAV_ITEMS[next]);
  }

  // 来自 HydroTwinViewer 的事件回调
  function onSelect(data) { selected.value = data; }
  function onStats({ fps, calls, triangles }) {
    stats.fps = fps;
    stats.calls = calls;
    stats.triangles = triangles;
  }
  function onMeasureResult(res) {
    if (!res) return;
    const horizontal = Math.hypot(res.to.x - res.from.x, res.to.z - res.from.z).toFixed(2);
    const text = res.mode === 'elevation'
      ? `高差 ΔH = ${res.elevation.toFixed(2)} m（水平距离 ${horizontal} m）`
      : `空间距离 = ${res.distance.toFixed(2)} m（高差 ${res.elevation.toFixed(2)} m）`;
    measureTip.value = text;
    showToast(text, 4200);
  }
  function onMeasureHint(text) { measureTip.value = text; }

  return {
    viewerRef, scenario, sceneConfig: SCENE_CONFIG,
    conditionId, rainOverride, weatherPeriod, activePopover, activeView,
    measureMode, measureTip, selected, toastText, clock, navActive, stats,
    layerState, facilityState, entityState, leftCollapsed, rightCollapsed,
    navItems: NAV_ITEMS, activeNavItem, tourIndex,
    site: SITE_CONFIG, layers: LAYER_DEFINITIONS, views: VIEW_PRESETS,
    quickFacilities: QUICK_FACILITY_TOGGLES, pipeMediumStyles: PIPE_MEDIUM_STYLES,
    extraLegend: EXTRA_LEGEND_ITEMS, facilities: FACILITIES, pipelines: PIPELINES,
    rainPresets: RAIN_PRESETS, weatherPeriods: WEATHER_PERIODS,
    conditionList: Object.values(CONDITIONS),
    metrics, rainIntensity, rainRate, weatherLabel, rainChart, unitRows, linkedPipelines, selectedOn,
    setCondition, setRain, setWeatherPeriod, setView, resetView,
    toggleLayer, toggleFacility, isEntityOn, toggleEntity, resetEntityStates,
    setMeasureMode, togglePopover, closePopover, pick, clearSelection, focusSelected,
    toggleSidebar, onNav, stepDemo,
    onSelect, onStats, onMeasureResult, onMeasureHint
  };
}
