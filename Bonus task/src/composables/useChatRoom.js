import { computed, onUnmounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useChatsStore } from '../store/chats';

export function useChatRoom(id) {
  const store = useChatsStore();
  const { chats, messages, sending } = storeToRefs(store);
  const chat = computed(() => chats.value.find(item => item.id === id.value));
  const chatMessages = computed(() => messages.value[id.value] || []);
  const error = ref('');
  let timer;

  async function load() {
    if (!id.value) return;
    try {
      await store.fetchMessages(id.value);
      await store.markRead(id.value);
      error.value = '';
    } catch {
      error.value = 'could not load messages.';
    }
  }

  watch(id, () => {
    clearInterval(timer);
    load();
    timer = setInterval(load, 2500);
  }, { immediate: true });

  onUnmounted(() => clearInterval(timer));

  async function send(text) {
    try {
      await store.sendMessage(id.value, text);
      error.value = '';
    } catch {
      error.value = 'message was not sent. try again.';
    }
  }

  return { chat, chatMessages, sending, error, send, load };
}
