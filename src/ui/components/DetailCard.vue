<template>
  <div v-if="item" class="detail-card is-open">
    <div class="detail-card__head">
      <div>
        <div class="detail-card__meta">
          <span class="detail-card__code">{{ item.code }}</span>
          <span class="detail-card__cat">{{ categoryLabel }}</span>
        </div>
        <h3>{{ item.name }}</h3>
      </div>
      <button @click="$emit('close')" title="关闭">✕</button>
    </div>

    <div class="detail-card__status" :class="{ 'is-off': isOn === false }">
      <i></i>{{ statusText }}
    </div>

    <!-- 随工况联动的实时模拟指标 -->
    <div v-if="liveRows.length" class="detail-card__live">
      <div v-for="[k, v] in liveRows" :key="k"><span>{{ k }}</span><b>{{ v }}</b></div>
    </div>

    <div class="detail-card__rows">
      <div v-for="[k, v] in rows" :key="k"><span>{{ k }}</span><b>{{ v }}</b></div>
    </div>
    <p v-if="item.desc" class="detail-card__desc">{{ item.desc }}</p>

    <div v-if="linked.length" class="detail-card__linked">
      <span>联动管段</span>
      <div v-for="p in linked" :key="p.id" :class="{ 'is-off': !p.on }">
        <i></i>{{ p.name }}<b>{{ p.on ? '过流' : '断流' }}</b>
      </div>
    </div>

    <div class="detail-card__actions">
      <button
        v-if="switchable"
        class="detail-card__switch"
        :class="{ 'is-off': manualOn === false }"
        @click="$emit('toggle-entity', item.id)"
      >{{ switchText }}</button>
      <button class="detail-card__locate" @click="$emit('focus', item.id, kind)">
        ⌖ 定位到此构件
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  item: { type: Object, default: null },
  rows: { type: Array, default: () => [] },
  status: { type: String, default: '' },
  switchable: { type: Boolean, default: false },
  isOn: { type: Boolean, default: true },
  manualOn: { type: Boolean, default: true },
  metrics: { type: Object, default: () => ({}) },
  linked: { type: Array, default: () => [] },
  kind: { type: String, default: 'facility' }
});
defineEmits(['close', 'toggle-entity', 'focus']);

const CATEGORIES = {
  pump: '泵站厂房', pumpUnit: '水泵机组', outlet: '出水口', basin: '水池',
  channel: '进水渠', intakeGate: '渠首闸门', rack: '拦污栅',
  gate: '泄水闸室', sluiceBay: '泄水闸孔', valve: '控制阀门',
  well: '检查井', building: '管理建筑', equipment: '配电设备', sensor: '监测点位',
  dam: '拦河大坝', damBay: '溢流表孔', damDeep: '泄洪深孔', damOutlet: '导流底孔',
  damPowerhouse: '坝后厂房', damTurbine: '水轮机组', damIntake: '坝身进水口',
  damLock: '五级船闸', damLockGate: '人字闸门', damLift: '垂直升船机',
  damCrane: '坝顶门机', damGauge: '坝面水尺'
};
const categoryLabel = computed(() => CATEGORIES[props.item?.category] || (props.kind === 'pipeline' ? '管网管段' : '水工构件'));
const statusText = computed(() => {
  if (props.isOn === false) {
    return props.manualOn === false ? '已关闭 / 隔离' : '上游断流 · 需开启关联设备';
  }
  if (props.item?.category === 'sluiceBay') {
    const pct = Math.round((props.metrics?.gateOpen ?? 0) * 100);
    return pct >= 99 ? '全开 · 过流' : `部分开启 ${pct}% · 过流`;
  }
  return props.status || '正常';
});
const switchText = computed(() => {
  if (props.manualOn === false) return '● 已关闭 · 开启';
  if (props.item?.category === 'sluiceBay') {
    return `● 已开启 ${Math.round((props.metrics?.gateOpen ?? 0) * 100)}% · 关闭`;
  }
  return '● 已开启 · 关闭';
});

const liveRows = computed(() => {
  const c = props.metrics;
  const item = props.item;
  if (!item || !c) return [];
  const rows = [];
  const off = props.isOn === false;
  if (props.kind === 'pipeline') rows.push(['当前流速系数', off ? '0.00 ×（断流）' : `${c.flowSpeed.toFixed(2)} ×`]);
  if (item.category === 'pumpUnit') {
    rows.push(['工况转速', off ? '0 r/min（停机）' : `${Math.round(245 * c.pumpPower / 1.83)} r/min`]);
    rows.push(['工况电流', off ? '0 A' : `${Math.round(218 * c.pumpPower / 1.83)} A`]);
  } else if (item.category === 'sluiceBay') {
    rows.push(['当前开度', off ? '0 %（落底）' : `${Math.round(c.gateOpen * 100)} %`]);
    rows.push(['单孔过流', off ? '0 m³/s' : `${Math.round(c.flow / 10)} m³/s`]);
  } else if (item.category === 'outlet') {
    rows.push(['当前出流', off ? '0 m³/s（关阀）' : `${Math.round(c.flow / 3)} m³/s`]);
    rows.push(['出口压力', off ? '—' : `${c.head.toFixed(2)} m 水头`]);
  } else if (item.category === 'dam') {
    rows.push(['库区水位', `${(c.reservoir ?? c.upstream + 3.4).toFixed(2)} m`]);
    rows.push(['坝体水头差', `${((c.reservoir ?? c.upstream + 3.4) - c.downstream).toFixed(2)} m`]);
  } else if (item.category === 'damBay' || item.category === 'damDeep' || item.category === 'damOutlet') {
    const cap = item.category === 'damBay' ? 110 : item.category === 'damDeep' ? 86 : 58;
    rows.push(['当前泄量', off ? '0 m³/s（关闭）' : `${Math.round(cap * (c.gateOpen ?? 0.5))} m³/s`]);
    rows.push(['库区水位', `${(c.reservoir ?? c.upstream + 3.4).toFixed(2)} m`]);
  } else if (item.category === 'damTurbine') {
    rows.push(['工况出力', off ? '0 MW（停机）' : `${Math.round((c.flowSpeed ?? 1) * 120)} MW`]);
    rows.push(['工作水头', `${((c.reservoir ?? c.upstream + 3.4) - c.downstream).toFixed(2)} m`]);
  } else if (item.category === 'sensor') {
    rows.push(['模拟读数', item.id === 'sensor-level-up' ? `${c.upstream.toFixed(2)} m` : `${c.flow} m³/s`]);
  }
  if (rows.length) rows.push(['所属工况', c.name || '模拟工况']);
  return rows;
});
</script>
