import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../actions/api';

export const useChatsStore = defineStore('chats', () => {
  const chats = ref([]);
  const messages = ref({});
  const search = ref('');
  const filter = ref('all');
  const loading = ref(false);
  const error = ref('');
  const sending = ref(false);

  async function fetchChats() {
    loading.value = chats.value.length === 0;
    try {
      const response = await api.get('/chats');
      chats.value = response.data;
      error.value = '';
    } catch {
      error.value = 'could not load chats. is the mock server running?';
    } finally {
      loading.value = false;
    }
  }

  async function fetchMessages(id) {
    const response = await api.get('/chats/' + id + '/messages');
    messages.value[id] = response.data;
  }

  async function markRead(id) {
    await api.post('/chats/' + id + '/read');
    const chat = chats.value.find(item => item.id === id);
    if (chat) chat.unread = 0;
  }

  async function sendMessage(id, text) {
    sending.value = true;
    try {
      const response = await api.post('/chats/' + id + '/messages', { text });
      if (!messages.value[id]) messages.value[id] = [];
      messages.value[id].push(response.data);
      await fetchChats();
    } finally {
      sending.value = false;
    }
  }

  return { chats, messages, search, filter, loading, error, sending, fetchChats, fetchMessages, markRead, sendMessage };
});
