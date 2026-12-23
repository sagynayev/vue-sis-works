<script setup>
import { computed } from 'vue'
import ItemPhoto from './ItemPhoto.vue'
import { statusLabels } from '../store/items'
import { useAuthStore } from '../store/auth'

const props = defineProps({ item: { type: Object, required: true }, saving: Boolean, showSave: { type: Boolean, default: true } })
defineEmits(['favorite'])
const auth = useAuthStore()
const canSave = computed(() => auth.user && props.showSave && !props.item.hidden &&
  (props.item.status !== 'collected' || props.item.isFavorite))
</script>

<template>
  <article class="item-card">
    <router-link class="card-image-link" :to="{ name: 'item', params: { id: item.id } }">
      <ItemPhoto :item="item" />
    </router-link>
    <div class="card-body">
      <div class="card-meta">
        <span>{{ item.category }}</span>
        <span class="status-label" :class="item.hidden ? 'hidden' : item.status">
          {{ item.hidden ? 'Hidden' : statusLabels[item.status] }}
        </span>
      </div>
      <h2 class="card-title">
        <router-link :to="{ name: 'item', params: { id: item.id } }">{{ item.title }}</router-link>
      </h2>
      <p class="card-condition">{{ item.condition }}</p>
      <p class="card-location">{{ item.pickup }}</p>
      <div class="card-bottom">
        <strong>Free</strong>
        <a-button v-if="canSave" size="small" :type="item.isFavorite ? 'default' : 'text'"
          :aria-pressed="item.isFavorite" :disabled="saving"
          @click="$emit('favorite', item, !item.isFavorite)">{{ item.isFavorite ? 'Saved' : 'Save' }}</a-button>
        <router-link v-else class="card-open" :to="{ name: 'item', params: { id: item.id } }">View listing</router-link>
      </div>
      <div v-if="$slots.actions" class="card-extra"><slot name="actions" /></div>
    </div>
  </article>
</template>
