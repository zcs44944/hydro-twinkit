<template>
  <section class="panel status-panel">
    <div class="panel__head">
      <span class="panel__title">1# 泵站形势</span>
      <span class="chip" :class="metrics.alarm ? 'chip--warn' : 'chip--ok'">
        {{ metrics.alarm ? '预警' : '正常' }}
      </span>
    </div>
    <div class="metric-grid">
      <div class="metric"><div class="metric__label">上游水位</div><div class="metric__val">{{ metrics.upstream.toFixed(2) }}</div><div class="metric__unit">m</div></div>
      <div class="metric"><div class="metric__label">下游水位</div><div class="metric__val">{{ metrics.downstream.toFixed(2) }}</div><div class="metric__unit">m</div></div>
      <div class="metric"><div class="metric__label">扬程</div><div class="metric__val">{{ metrics.head.toFixed(2) }}</div><div class="metric__unit">m</div></div>
      <div class="metric"><div class="metric__label">效率</div><div class="metric__val">{{ metrics.efficiency.toFixed(1) }}</div><div class="metric__unit">%</div></div>
    </div>
  </section>

  <section class="panel unit-panel">
    <div class="panel__head"><span class="panel__title">2# 泵组状态</span><span class="panel__en">PUMP UNITS</span></div>
    <div class="kv-list">
      <div v-for="[k, v, warn] in unitRows" :key="k" class="kv-row">
        <span>{{ k }}</span><b :class="{ 'text-warn': warn }">{{ v }}</b>
      </div>
    </div>
  </section>

  <section class="panel hint-panel">
    <div class="panel__head"><span class="panel__title">3# 运行提示</span><span class="panel__en">NOTICE</span></div>
    <ul class="hint-list"><li v-for="(h, i) in metrics.hint" :key="i">{{ h }}</li></ul>
  </section>
</template>

<script setup>
defineProps({
  metrics: { type: Object, required: true },
  unitRows: { type: Array, required: true }
});
</script>
