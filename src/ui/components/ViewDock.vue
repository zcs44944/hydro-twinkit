<template>
  <div class="view-dock" role="toolbar" aria-label="预设视角">
    <div class="view-dock__inner">
      <button
        v-for="(v, key) in presets"
        :key="key"
        class="view-chip"
        :class="{ 'is-active': activeView === key }"
        @click="$emit('set-view', key)"
        :title="`${v.name}（${v.shortcut}）`"
      >
        <span class="view-chip__icon">{{ v.icon || v.shortcut }}</span>
        <span class="view-chip__label">{{ v.name }}</span>
      </button>
      <span class="view-dock__divider"></span>
      <button class="view-chip view-chip--reset" title="视角复位" @click="$emit('reset')">⟲</button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  presets: { type: Object, required: true },
  activeView: { type: String, required: true }
});
defineEmits(['set-view', 'reset']);
</script>
