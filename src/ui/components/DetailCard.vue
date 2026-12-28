<template>
  <div v-if="item" class="detail-card is-open">
    <div class="detail-card__head">
      <div>
        <span class="detail-card__code">{{ item.code }}</span>
        <h3>{{ item.name }}</h3>
      </div>
      <button @click="$emit('close')" title="关闭">✕</button>
    </div>
    <div class="detail-card__status"><i></i>{{ status }}</div>
    <div class="detail-card__rows">
      <div v-for="[k, v] in rows" :key="k"><span>{{ k }}</span><b>{{ v }}</b></div>
    </div>
    <p v-if="item.desc" class="detail-card__desc">{{ item.desc }}</p>
  </div>
</template>

<script setup>
defineProps({
  item: { type: Object, default: null },
  rows: { type: Array, default: () => [] },
  status: { type: String, default: '' }
});
defineEmits(['close']);
</script>
