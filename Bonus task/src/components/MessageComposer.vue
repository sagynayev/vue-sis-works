<template>
  <form class="composer" @submit.prevent="submit">
    <a-input v-model:value="text" placeholder="write a message..." :maxlength="500" :disabled="sending" />
    <a-button type="primary" html-type="submit" :loading="sending">send</a-button>
  </form>
</template>

<script setup>
import { ref } from 'vue';

defineProps({ sending: Boolean });
const emit = defineEmits(['send']);
const text = ref('');

function submit() {
  if (!text.value.trim()) return;
  emit('send', text.value.trim());
  text.value = '';
}
</script>
