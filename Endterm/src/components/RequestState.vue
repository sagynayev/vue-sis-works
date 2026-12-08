<script setup>
defineProps({ loading: Boolean, error: String })
defineEmits(['retry'])
</script>

<template>
  <div v-if="loading" class="request-state" role="status"><a-spin /> <span>Loading…</span></div>
  <div v-else-if="error" class="request-state" role="alert">
    <a-alert type="error" :message="error" show-icon />
    <a-button @click="$emit('retry')">Try again</a-button>
  </div>
  <slot v-else />
</template>
