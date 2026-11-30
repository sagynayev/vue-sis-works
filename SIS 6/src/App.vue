<template>
  <a-layout class="app-layout">
    <a-layout-header class="header">
      <div class="header-inner">
        <RouterLink to="/tasks">sis 6</RouterLink>
        <div class="header-right">
          <span>my task board</span>
          <a-button v-if="auth.token" size="small" @click="leave">log out</a-button>
        </div>
      </div>
    </a-layout-header>
    <a-layout-content class="content"><RouterView /></a-layout-content>
    <a-layout-footer class="footer">sis 6 · vue 3 + pinia</a-layout-footer>
  </a-layout>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();
const router = useRouter();

function leave() {
  auth.logout();
  router.push('/login');
}
</script>
