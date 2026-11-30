<template>
  <main class="login-page">
    <a-card class="login-card" title="small chat">
      <p>a tiny chat demo. log in to see your chats.</p>
      <p class="demo-login">student@example.com / 123456</p>
      <form class="login-form" @submit.prevent="submit">
        <label for="email">email</label>
        <a-input id="email" v-model:value="email" type="email" autocomplete="username" />
        <label for="password">password</label>
        <a-input-password id="password" v-model:value="password" autocomplete="current-password" />
        <a-alert v-if="error" type="error" :message="error" show-icon />
        <a-button type="primary" html-type="submit" :loading="loading">log in</a-button>
      </form>
    </a-card>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/auth';

const router = useRouter();
const auth = useAuthStore();
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    await auth.login(email.value, password.value);
    router.push('/chats');
  } catch (requestError) {
    error.value = requestError.response?.data?.error || 'could not log in. check the mock server.';
  } finally {
    loading.value = false;
  }
}
</script>
