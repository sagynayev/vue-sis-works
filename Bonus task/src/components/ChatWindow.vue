<template>
  <section class="chat-window">
    <template v-if="chat">
      <div class="chat-header">
        <RouterLink to="/chats" class="back-button">←</RouterLink>
        <ChatAvatar :letter="chat.avatar" :color="chat.color" :size="36" />
        <strong>{{ chat.name }}</strong>
      </div>
      <div ref="messageBox" class="messages">
        <MessageBubble v-for="message in chatMessages" :key="message.id" :message="message" />
      </div>
      <a-alert v-if="error" type="error" :message="error" show-icon class="message-error" />
      <MessageComposer :key="id" :sending="sending" @send="send" />
    </template>
    <a-result v-else status="404" title="chat not found" />
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useChatRoom } from '../composables/useChatRoom';
import ChatAvatar from './ChatAvatar.vue';
import MessageBubble from './MessageBubble.vue';
import MessageComposer from './MessageComposer.vue';

const props = defineProps({ id: { type: String, required: true } });
const id = computed(() => props.id);
const { chat, chatMessages, sending, error, send } = useChatRoom(id);
const messageBox = ref(null);

watch(chatMessages, async () => {
  await nextTick();
  if (messageBox.value) messageBox.value.scrollTop = messageBox.value.scrollHeight;
}, { deep: true });
</script>
