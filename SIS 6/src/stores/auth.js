import { defineStore } from 'pinia';
import { ref } from 'vue';

function savedToken() {
  try {
    return localStorage.getItem('sis6-token') || '';
  } catch {
    return '';
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(savedToken());

  function login(email, password) {
    if (email.trim() !== 'student@example.com' || password !== '123456') return false;
    token.value = 'demo-' + crypto.randomUUID();
    try {
      localStorage.setItem('sis6-token', token.value);
    } catch {
      token.value = '';
      return false;
    }
    return true;
  }

  function logout() {
    token.value = '';
    try {
      localStorage.removeItem('sis6-token');
    } catch {
      return;
    }
  }

  return { token, login, logout };
});
