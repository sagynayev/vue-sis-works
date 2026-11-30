<template>
  <a-avatar :size="size" :style="{ backgroundColor: color }">{{ letter }}</a-avatar>
</template>

<script setup>
defineProps({ letter: String, color: String, size: { type: Number, default: 44 } });
</script>
