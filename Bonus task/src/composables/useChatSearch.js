import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useChatsStore } from '../store/chats';

export function useChatSearch() {
  const store = useChatsStore();
  const { chats, search, filter } = storeToRefs(store);
  const filteredChats = computed(() => chats.value.filter(chat => {
    const matchesName = chat.name.toLowerCase().includes(search.value.trim().toLowerCase());
    const matchesFilter = filter.value === 'all' || chat.unread > 0;
    return matchesName && matchesFilter;
  }));

  return { search, filter, filteredChats };
}
