<template>
  <div class="tour-bar">
    <span class="tour-bar__step">{{ String(index + 1).padStart(2, '0') }} / {{ String(total).padStart(2, '0') }}</span>
    <div class="tour-bar__body">
      <b>{{ title }}</b>
      <span>{{ desc }}</span>
    </div>
    <div class="tour-bar__actions">
      <button @click="$emit('step', -1)" title="上一幕">‹ 上一幕</button>
      <button @click="$emit('step', 1)" title="下一幕">下一幕 ›</button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  index: { type: Number, required: true },
  total: { type: Number, required: true },
  title: { type: String, required: true },
  desc: { type: String, required: true }
});
defineEmits(['step']);
</script>
