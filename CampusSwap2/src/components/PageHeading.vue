<script setup>
defineProps({ title: String, description: String })
</script>

<template>
  <div class="page-top">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="description" class="page-description">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="heading-actions"><slot /></div>
  </div>
</template>
