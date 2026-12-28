<template>
  <div class="view-dock">
    <button
      v-for="(v, key) in presets"
      :key="key"
      class="view-btn"
      :class="{ 'is-active': activeView === key }"
      @click="$emit('set-view', key)"
      :title="v.name"
    >
      <span class="view-btn__icon">{{ v.shortcut }}</span>
      <span class="view-btn__label">{{ v.name }}</span>
    </button>
    <button class="view-reset" title="视角复位" @click="$emit('reset')">⟲</button>
  </div>
</template>

<script setup>
defineProps({
  presets: { type: Object, required: true },
  activeView: { type: String, required: true }
});
defineEmits(['set-view', 'reset']);
</script>
