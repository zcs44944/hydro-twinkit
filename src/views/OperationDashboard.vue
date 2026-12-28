<template>
  <!-- 演示视图：消费可复用组件 HydroTwinViewer，并在其上层装配业务面板 -->
  <HydroTwinViewer
    ref="viewerRef"
    class="dashboard-viewer"
    :scenario="controller.scenario"
    :config="controller.sceneConfig"
    :condition="controller.conditionId.value"
    :rain-override="controller.rainOverride.value"
    :active-view="controller.activeView.value"
    :layer-visibility="controller.layerState"
    :entity-visibility="controller.facilityState"
    :measure-mode="controller.measureMode.value"
    @select="controller.onSelect"
    @stats="controller.onStats"
    @measure="controller.onMeasureResult"
    @measure-hint="controller.onMeasureHint"
  />

  <aside class="panel-col panel-col--left">
    <WeatherPanel
      :period="controller.weatherPeriod.value"
      :periods="controller.weatherPeriods"
      :presets="controller.rainPresets"
      :intensity="controller.rainIntensity.value"
      :rain-rate="controller.rainRate.value"
      :weather-label="controller.weatherLabel.value"
      :chart="controller.rainChart.value"
      @change-period="controller.setWeatherPeriod"
      @set-rain="controller.setRain"
    />
    <ScenarioPanel
      :conditions="controller.conditionList"
      :condition-id="controller.conditionId.value"
      :tools="TOOLS"
      :active-popover="controller.activePopover.value"
      @set-condition="controller.setCondition"
      @toggle-popover="controller.togglePopover"
    />
  </aside>

  <aside class="panel-col panel-col--right">
    <RightSidebar :metrics="controller.metrics.value" :unit-rows="controller.unitRows.value" />
  </aside>

  <ToolPopover
    :active-popover="controller.activePopover.value"
    :layers="controller.layers"
    :layer-state="controller.layerState"
    :quick-facilities="controller.quickFacilities"
    :facility-state="controller.facilityState"
    :measure-mode="controller.measureMode.value"
    :measure-tip="controller.measureTip.value"
    :pipe-medium-styles="controller.pipeMediumStyles"
    :extra-legend="controller.extraLegend"
    :facilities="controller.facilities"
    :pipelines="controller.pipelines"
    @close="controller.closePopover"
    @toggle-layer="controller.toggleLayer"
    @toggle-facility="controller.toggleFacility"
    @set-measure="controller.setMeasureMode"
    @pick="controller.pick"
  />

  <DetailCard
    :item="selectedItem"
    :rows="selectedRows"
    :status="selectedStatus"
    @close="controller.clearSelection"
  />

  <ViewDock
    :presets="controller.views"
    :active-view="controller.activeView.value"
    @set-view="controller.setView"
    @reset="controller.resetView"
  />

  <StatusBar
    :disclaimer="controller.site.disclaimer"
    :metrics="controller.metrics.value"
    :stats="controller.stats"
  />

  <div class="toast" :class="{ 'is-show': !!controller.toastText.value }">{{ controller.toastText.value }}</div>
</template>

<script setup>
import { computed } from 'vue';
import { HydroTwinViewer } from '../twin/index.js';
import WeatherPanel from '../ui/components/WeatherPanel.vue';
import ScenarioPanel from '../ui/components/ScenarioPanel.vue';
import RightSidebar from '../ui/components/RightSidebar.vue';
import ToolPopover from '../ui/components/ToolPopover.vue';
import DetailCard from '../ui/components/DetailCard.vue';
import ViewDock from '../ui/components/ViewDock.vue';
import StatusBar from '../ui/components/StatusBar.vue';

const props = defineProps({
  controller: { type: Object, required: true }
});
const controller = props.controller;

const TOOLS = [
  { key: 'layers', label: '图层管理' },
  { key: 'measure', label: '测量工具' },
  { key: 'legend', label: '图例' },
  { key: 'catalog', label: '设施清单' }
];

const selectedItem = computed(() => {
  const sel = controller.selected.value;
  if (!sel) return null;
  return sel.kind === 'pipeline'
    ? controller.pipelines.find((p) => p.id === sel.id)
    : controller.facilities.find((f) => f.id === sel.id);
});
const selectedRows = computed(() => {
  const item = selectedItem.value;
  if (!item) return [];
  return item.params || [
    ['管线编号', item.code],
    ['管线类型', controller.pipeMediumStyles[item.type]?.name],
    ['管径', item.diameter],
    ['材质', item.material],
    ['设计流量', item.designFlow],
    ['设计压力', item.pressure]
  ];
});
const selectedStatus = computed(() => {
  const item = selectedItem.value;
  if (!item) return '';
  return item.status || controller.pipeMediumStyles[item.type]?.desc || '正常';
});
</script>

<style scoped>
.dashboard-viewer {
  position: fixed;
  inset: 0;
  z-index: 0;
}
</style>
