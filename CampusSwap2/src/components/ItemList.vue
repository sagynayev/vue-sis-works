<script setup>
import ItemCard from './ItemCard.vue'

defineProps({
  items: { type: Array, required: true },
  empty: String,
  saving: Boolean,
  showSave: { type: Boolean, default: true },
})
defineEmits(['favorite'])
</script>

<template>
  <div v-if="items.length" class="item-list">
    <ItemCard v-for="item in items" :key="item.id" :item="item" :saving="saving" :show-save="showSave"
      @favorite="(entry, saved) => $emit('favorite', entry, saved)">
      <template v-if="$slots.actions" #actions><slot name="actions" :item="item" /></template>
    </ItemCard>
  </div>
  <div v-else class="empty-state" role="status">
    <h2>{{ empty || 'No items found.' }}</h2>
    <p>Try another search or change the filters.</p>
    <slot name="empty" />
  </div>
</template>
