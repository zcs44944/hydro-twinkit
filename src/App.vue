<template>
  <!-- 应用外壳：顶栏导航与当前激活视图；三维能力由视图内的 HydroTwinViewer 提供 -->
  <TopBar :clock="controller.clock.value" :alarm="controller.metrics.value.alarm" />
  <NavTabs :items="controller.navItems" :active-label="controller.navActive.value" @select="controller.onNav" />
  <component :is="activeView" v-if="activeView" :controller="controller" />
</template>

<script setup>
import { computed } from 'vue';
import { useDashboardController } from './ui/useDashboardController.js';
import { resolveView } from './views/viewRegistry.js';
import TopBar from './ui/layout/TopBar.vue';
import NavTabs from './ui/layout/NavTabs.vue';
import './styles/tokens.css';
import './styles/dashboard.css';

const controller = useDashboardController();
const activeView = computed(() => resolveView(controller.navActive.value));
</script>
