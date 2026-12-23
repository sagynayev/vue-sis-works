<script setup>
import { categories, statusLabels } from '../store/items'

defineProps({
  search: String, category: String, status: String, sort: String,
  includeCollected: { type: Boolean, default: true },
})
defineEmits(['update:search', 'update:category', 'update:status', 'update:sort'])
</script>

<template>
  <div class="filters">
    <div class="filter-search">
      <label for="listing-search">Search</label>
      <a-input id="listing-search" :value="search" placeholder="Search by item or pickup point" allow-clear
        @update:value="$emit('update:search', $event)" />
    </div>
    <div class="filter-field">
      <label>Category</label>
      <a-select :value="category" aria-label="Category" @change="$emit('update:category', $event)">
        <a-select-option value="">All categories</a-select-option>
        <a-select-option v-for="entry in categories" :key="entry" :value="entry">{{ entry }}</a-select-option>
      </a-select>
    </div>
    <div class="filter-field">
      <label>Status</label>
      <a-select :value="status" aria-label="Status" @change="$emit('update:status', $event)">
        <a-select-option value="">All statuses</a-select-option>
        <template v-for="(label, value) in statusLabels" :key="value">
          <a-select-option v-if="includeCollected || value !== 'collected'" :value="value">{{ label }}</a-select-option>
        </template>
      </a-select>
    </div>
    <div class="filter-field">
      <label>Sort by</label>
      <a-select :value="sort" aria-label="Sort by" @change="$emit('update:sort', $event)">
        <a-select-option value="newest">Newest first</a-select-option>
        <a-select-option value="oldest">Oldest first</a-select-option>
        <a-select-option value="title">Item name</a-select-option>
      </a-select>
    </div>
  </div>
</template>
