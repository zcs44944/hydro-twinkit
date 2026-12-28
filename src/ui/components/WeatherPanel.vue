<template>
  <section class="panel weather-panel">
    <div class="panel__head">
      <span class="panel__title">天气与雨量</span><span class="panel__en">WEATHER</span>
    </div>
    <div class="seg-tabs">
      <button
        v-for="p in periods"
        :key="p.id"
        :class="{ 'is-active': period === p.id }"
        @click="$emit('change-period', p.id)"
      >{{ p.label }}</button>
    </div>
    <div class="weather-main">
      <div class="weather-temp"><span>{{ rainRate }}</span><small>mm/h</small></div>
      <div class="weather-desc"><b>{{ weatherLabel }}</b><span>实时降雨强度（模拟）</span></div>
    </div>
    <div class="rain-levels">
      <button
        v-for="preset in presets"
        :key="preset.label"
        :class="{ 'is-active': Math.abs(intensity - preset.intensity) < 0.08 }"
        @click="$emit('set-rain', preset.intensity)"
      >{{ preset.label }}</button>
    </div>
    <div class="weather-foot">溶解氧 8.2 mg/L · 水温 18.4℃ · 模拟值 WebGLChart</div>
  </section>

  <section class="panel rain-panel">
    <div class="panel__head">
      <span class="panel__title">24 小时雨量过程</span><span class="panel__en">RAINFALL / mm/h</span>
    </div>
    <div v-html="chart"></div>
  </section>
</template>

<script setup>
defineProps({
  period: { type: String, required: true },
  periods: { type: Array, required: true },
  presets: { type: Array, required: true },
  intensity: { type: Number, required: true },
  rainRate: { type: Number, required: true },
  weatherLabel: { type: String, required: true },
  chart: { type: String, required: true }
});
defineEmits(['change-period', 'set-rain']);
</script>
