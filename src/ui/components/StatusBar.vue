<template>
  <div class="statusbar">
    <span class="statusbar__dot"></span>
    <span>{{ disclaimer }}</span>
    <span class="statusbar__sep">|</span>
    <span>水头 <b>{{ metrics.head.toFixed(2) }}</b> m</span>
    <span class="statusbar__sep">|</span>
    <span>总流量 <b>{{ Math.round(metrics.flow) }}</b> m³/s</span>
    <span class="statusbar__sep">|</span>
    <span>FPS <b>{{ stats.fps }}</b></span>
    <span class="statusbar__sep">|</span>
    <span>绘制调用 <b>{{ stats.calls }}</b></span>
  </div>
</template>

<script setup>
defineProps({
  disclaimer: { type: String, required: true },
  metrics: { type: Object, required: true },
  stats: { type: Object, required: true }
});
</script>
