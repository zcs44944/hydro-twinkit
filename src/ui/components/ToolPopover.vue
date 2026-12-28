<template>
  <div v-if="activePopover" class="popover is-open">
    <div class="popover__title">
      {{ TITLES[activePopover] }}
      <button class="popover__close" @click="$emit('close')">✕</button>
    </div>

    <!-- 图层与单体显隐 -->
    <template v-if="activePopover === 'layers'">
      <div class="popover__sub">场景图层</div>
      <div class="toggle-grid">
        <button v-for="l in layers" :key="l.id" class="toggle-item"
          :class="{ 'is-on': layerState[l.id] }" @click="$emit('toggle-layer', l.id)">
          <span></span>{{ l.name }}
        </button>
      </div>
      <div class="popover__sub">单体显隐</div>
      <div class="toggle-grid">
        <button v-for="f in quickFacilities" :key="f.id" class="toggle-item"
          :class="{ 'is-on': facilityState[f.id] !== false }" @click="$emit('toggle-facility', f.id)">
          <span></span>{{ f.name }}
        </button>
      </div>
    </template>

    <!-- 测量工具 -->
    <template v-else-if="activePopover === 'measure'">
      <div class="measure-btns">
        <button :class="{ 'is-active': measureMode === 'distance' }" @click="$emit('set-measure', 'distance')">距离测量</button>
        <button :class="{ 'is-active': measureMode === 'elevation' }" @click="$emit('set-measure', 'elevation')">高程测量</button>
        <button :class="{ 'is-active': !measureMode }" @click="$emit('set-measure', null)">退出</button>
      </div>
      <div class="measure-tip">{{ measureTip }}</div>
    </template>

    <!-- 图例说明 -->
    <template v-else-if="activePopover === 'legend'">
      <div class="popover__sub">管线介质</div>
      <div v-for="(p, key) in pipeMediumStyles" :key="key" class="legend-row">
        <i :style="{ background: p.color }"></i><b>{{ p.name }}</b><span>{{ p.desc }}</span>
      </div>
      <div class="popover__sub">颜色与标识</div>
      <div v-for="item in extraLegend" :key="item.name" class="legend-row">
        <i :style="{ background: item.color }"></i><b>{{ item.name }}</b><span>{{ item.desc }}</span>
      </div>
    </template>

    <!-- 设施与管线清单 -->
    <template v-else-if="activePopover === 'catalog'">
      <div class="catalog-head">
        <span class="popover__sub">水工设施（点击查看详情 / 右侧开关启停）</span>
        <button class="catalog-reset" @click="$emit('reset-states')">复位设备</button>
      </div>
      <div class="catalog-list">
        <div v-for="f in facilities" :key="f.id" class="catalog-row">
          <button class="catalog-item" @click="$emit('pick', f.id, 'facility')">
            <span>{{ f.code }}</span>{{ f.name }}
          </button>
          <button
            v-if="f.switchable"
            class="catalog-switch"
            :class="{ 'is-off': entityState[f.id] === false }"
            :title="`${entityState[f.id] === false ? '开启' : '关闭'} ${f.name}`"
            @click="$emit('toggle-entity', f.id)"
          >{{ entityState[f.id] === false ? '开启' : '关闭' }}</button>
        </div>
      </div>
      <div class="popover__sub">管网管段（可逐段启停）</div>
      <div class="catalog-list">
        <div v-for="p in pipelines" :key="p.id" class="catalog-row">
          <button class="catalog-item" @click="$emit('pick', p.id, 'pipeline')">
            <span>{{ p.code }}</span>{{ p.name }}
          </button>
          <button
            class="catalog-switch"
            :class="{ 'is-off': entityState[p.id] === false }"
            :title="`${entityState[p.id] === false ? '开启' : '关闭'} ${p.name}`"
            @click="$emit('toggle-entity', p.id)"
          >{{ entityState[p.id] === false ? '开启' : '关闭' }}</button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
const TITLES = {
  layers: '图层开关',
  measure: '测量工具',
  legend: '图例说明',
  catalog: '设施与管线清单'
};

defineProps({
  activePopover: { type: String, default: null },
  layers: { type: Array, required: true },
  layerState: { type: Object, required: true },
  quickFacilities: { type: Array, required: true },
  facilityState: { type: Object, required: true },
  measureMode: { type: String, default: null },
  measureTip: { type: String, required: true },
  pipeMediumStyles: { type: Object, required: true },
  extraLegend: { type: Array, required: true },
  facilities: { type: Array, required: true },
  pipelines: { type: Array, required: true },
  entityState: { type: Object, default: () => ({}) }
});
defineEmits(['close', 'toggle-layer', 'toggle-facility', 'set-measure', 'pick', 'toggle-entity', 'reset-states']);
</script>
