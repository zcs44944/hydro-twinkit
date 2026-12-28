<template>
  <section class="panel control-panel">
    <div class="panel__head">
      <span class="panel__title">工况模拟控制</span><span class="panel__en">SCENARIO</span>
    </div>
    <div class="cond-grid">
      <button
        v-for="c in conditions"
        :key="c.id"
        class="cond-btn"
        :class="{ 'is-active': conditionId === c.id }"
        @click="$emit('set-condition', c.id)"
      >
        <span class="cond-btn__name">{{ c.name }}</span>
        <span class="cond-btn__tag" :class="c.alarm ? 'tag--warn' : 'tag--ok'">{{ c.tag }}</span>
      </button>
    </div>
    <div class="tool-row">
      <button
        v-for="t in tools"
        :key="t.key"
        class="tool-btn"
        :class="{ 'is-active': activePopover === t.key }"
        @click="$emit('toggle-popover', t.key)"
      >{{ t.label }}</button>
    </div>
  </section>
</template>

<script setup>
defineProps({
  conditions: { type: Array, required: true },
  conditionId: { type: String, required: true },
  tools: { type: Array, required: true },
  activePopover: { type: String, default: null }
});
defineEmits(['set-condition', 'toggle-popover']);
</script>
