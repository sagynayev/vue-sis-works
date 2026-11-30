<template>
  <div class="message-row" :class="{ mine: message.mine }">
    <div class="message-bubble"><p>{{ message.text }}</p><small>{{ message.time }}</small></div>
  </div>
</template>

<script setup>
defineProps({ message: { type: Object, required: true } });
</script>
