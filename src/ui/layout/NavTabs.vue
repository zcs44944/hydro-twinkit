<template>
  <nav class="navtabs">
    <button
      v-for="item in items"
      :key="item.id"
      class="navtab"
      :class="{ 'is-active': item.label === activeLabel }"
      @click="$emit('select', item.label)"
    >{{ item.label }}</button>
  </nav>
</template>

<script setup>
defineProps({
  items: { type: Array, required: true },
  activeLabel: { type: String, required: true }
});
defineEmits(['select']);
</script>
