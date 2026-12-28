<template>
  <header class="topbar">
    <div class="brand">
      <div class="brand__logo">{{ SITE_CONFIG.brandLogo }}</div>
      <div class="brand__text">
        <div class="brand__name">{{ SITE_CONFIG.name }}</div>
        <div class="brand__en">{{ SITE_CONFIG.enName }}</div>
      </div>
    </div>
    <div class="topbar__title">
      <span class="topbar__line"></span>
      <h1>{{ SITE_CONFIG.title }}</h1>
      <span class="topbar__line"></span>
    </div>
    <div class="topbar__meta">
      <span class="meta-clock">{{ clock }}</span>
      <span class="meta-badge" :class="{ 'is-warn': alarm }">
        ● {{ alarm ? '工况预警' : '运行正常' }}
      </span>
      <span class="meta-help" :title="SITE_CONFIG.disclaimer">演示版 ⓘ</span>
    </div>
  </header>
</template>

<script setup>
import { SITE_CONFIG } from '../../config/site.config.js';

defineProps({
  clock: { type: String, required: true },
  alarm: { type: Boolean, default: false }
});
</script>
