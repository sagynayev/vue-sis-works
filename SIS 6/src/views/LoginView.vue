<template>
  <a-card class="login-card" title="log in">
    <p>demo account: student@example.com / 123456</p>
    <form class="login-form" @submit.prevent="submit">
      <label for="email">email</label>
      <a-input id="email" v-model:value="email" type="email" autocomplete="username" />
      <label for="password">password</label>
      <a-input-password id="password" v-model:value="password" autocomplete="current-password" />
      <p v-if="error" class="error">{{ error }}</p>
      <a-button type="primary" html-type="submit">log in</a-button>
    </form>
  </a-card>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const router = useRouter();
const email = ref('');
const password = ref('');
const error = ref('');

function submit() {
  if (auth.login(email.value, password.value)) {
    router.push('/tasks');
  } else {
    error.value = 'wrong login or browser storage is unavailable.';
  }
}
</script>
