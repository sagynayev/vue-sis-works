import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../actions/api';

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('bonus-chat-token') || '');
  const user = ref(null);
  const checked = ref(false);

  async function login(email, password) {
    const response = await api.post('/login', { email, password });
    token.value = response.data.token;
    user.value = response.data.user;
    localStorage.setItem('bonus-chat-token', token.value);
    checked.value = true;
  }

  async function check() {
    if (!token.value) return false;
    if (checked.value) return true;
    try {
      const response = await api.get('/me');
      user.value = response.data;
      checked.value = true;
      return true;
    } catch {
      logout();
      return false;
    }
  }

  function logout() {
    token.value = '';
    user.value = null;
    checked.value = false;
    localStorage.removeItem('bonus-chat-token');
  }

  return { token, user, checked, login, check, logout };
});
