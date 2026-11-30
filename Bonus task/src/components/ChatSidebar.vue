<template>
  <aside class="sidebar">
    <div class="sidebar-top">
      <div class="sidebar-title"><h1>small chat</h1><a-button size="small" @click="leave">log out</a-button></div>
      <a-input v-model:value="search" placeholder="search chats" allow-clear />
      <a-radio-group v-model:value="filter" button-style="solid" size="small" class="chat-filters">
        <a-radio-button value="all">all</a-radio-button>
        <a-radio-button value="unread">unread</a-radio-button>
      </a-radio-group>
    </div>
    <a-alert v-if="store.error" type="error" :message="store.error" show-icon class="sidebar-error">
      <template #action><a-button size="small" @click="store.fetchChats()">retry</a-button></template>
    </a-alert>
    <div v-if="store.loading" class="sidebar-loading"><a-spin /></div>
    <a-empty v-else-if="filteredChats.length === 0" description="no chats found" />
    <div v-else class="chat-list">
      <RouterLink v-for="chat in filteredChats" :key="chat.id" :to="'/chats/' + chat.id" class="chat-link" :class="{ selected: chat.id === selectedId }">
        <ChatAvatar :letter="chat.avatar" :color="chat.color" />
        <div class="chat-info"><strong>{{ chat.name }}</strong><span>{{ chat.lastMessage }}</span></div>
        <a-badge v-if="chat.unread" :count="chat.unread" />
      </RouterLink>
    </div>
  </aside>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { useChatsStore } from '../store/chats';
import { useAuthStore } from '../store/auth';
import { useChatSearch } from '../composables/useChatSearch';
import ChatAvatar from './ChatAvatar.vue';

defineProps({ selectedId: String });
const router = useRouter();
const store = useChatsStore();
const auth = useAuthStore();
const { search, filter, filteredChats } = useChatSearch();

function leave() {
  auth.logout();
  router.push('/login');
}
</script>
