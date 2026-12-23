<script setup>
defineProps({ stats: { type: Array, required: true } })
</script>

<template>
  <div class="stat-grid">
    <div v-for="stat in stats" :key="stat.label" class="stat">
      <span>{{ stat.label }}</span>
      <strong>{{ stat.value }}</strong>
    </div>
  </div>
</template>
