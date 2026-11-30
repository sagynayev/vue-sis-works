<template>
  <div class="chat-app">
    <ChatSidebar :selected-id="selectedId" />
    <ChatWindow v-if="selectedId" :id="selectedId" />
    <div v-else class="chat-placeholder"><a-empty description="pick a chat to start talking" /></div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useChatsStore } from '../store/chats';
import ChatSidebar from '../components/ChatSidebar.vue';
import ChatWindow from '../components/ChatWindow.vue';

const route = useRoute();
const store = useChatsStore();
const selectedId = computed(() => typeof route.params.id === 'string' ? route.params.id : '');
let timer;

onMounted(() => {
  store.fetchChats();
  timer = setInterval(() => store.fetchChats(), 3000);
});

onUnmounted(() => clearInterval(timer));
</script>
