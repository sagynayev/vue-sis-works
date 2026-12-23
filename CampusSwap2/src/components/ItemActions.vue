<script setup>
import { Popconfirm as APopconfirm } from 'ant-design-vue'
import { computed } from 'vue'
import { useAuthStore } from '../store/auth'

const props = defineProps({
  item: { type: Object, required: true },
  loading: Boolean,
  mode: { type: String, default: 'detail' },
})
defineEmits(['action'])
const auth = useAuthStore()
const owns = computed(() => auth.user?.id === props.item.ownerId)
const reservedByMe = computed(() => auth.user?.id === props.item.reservedBy)
const canRemove = computed(() => owns.value || auth.isModerator)
const canEdit = computed(() => owns.value && auth.isVerified && props.item.status === 'available' && !props.item.hidden)
</script>

<template>
  <div v-if="auth.user" class="item-actions">
    <a-button v-if="mode === 'detail' && !owns && auth.isVerified && !item.hidden && item.status === 'available'"
      type="primary" :loading="loading" @click="$emit('action', 'reserve', item)">Reserve item</a-button>
    <a-button v-if="mode !== 'moderation' && reservedByMe && item.status === 'reserved'"
      :disabled="loading" @click="$emit('action', 'cancel', item)">Cancel reservation</a-button>
    <a-button v-if="mode !== 'moderation' && owns && item.status === 'reserved'" type="primary"
      :disabled="loading" @click="$emit('action', 'complete', item)">Confirm handover</a-button>
    <router-link v-if="canEdit && ['detail', 'mine'].includes(mode)"
      class="button-link" :to="{ name: 'edit', params: { id: item.id } }">Edit</router-link>
    <a-popconfirm v-if="['detail', 'mine', 'moderation'].includes(mode) && canRemove" title="Remove this listing?"
      ok-text="Remove" cancel-text="Cancel" @confirm="$emit('action', 'remove', item)">
      <a-button danger :disabled="loading">Delete</a-button>
    </a-popconfirm>
  </div>
</template>
