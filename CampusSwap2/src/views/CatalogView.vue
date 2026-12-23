<script setup>
import RequestState from '../components/RequestState.vue'
import ItemFilters from '../components/ItemFilters.vue'
import ItemList from '../components/ItemList.vue'
import { useItemCollection } from '../composables/useItemCollection'
import { useItemFilters } from '../composables/useItemFilters'
import { useItemActions } from '../composables/useItemActions'

const { items, loading, error, load } = useItemCollection('catalog')
const { search, category, status, sort, visibleItems } = useItemFilters(items)
const { loading: saving, error: actionError, act } = useItemActions()
</script>

<template>
  <section class="catalog-intro">
    <h1>Browse listings</h1>
    <router-link class="primary-link" to="/create">New listing</router-link>
  </section>
  <section class="catalog-section" aria-label="Browse listings">
    <p v-if="!loading && !error" class="result-count">{{ visibleItems.length }} {{ visibleItems.length === 1 ? 'item' : 'items' }}</p>
    <a-alert v-if="actionError" class="notice" type="error" :message="actionError" show-icon />
    <RequestState :loading="loading" :error="error" @retry="load">
      <ItemFilters :include-collected="false" v-model:search="search" v-model:category="category" v-model:status="status" v-model:sort="sort" />
      <ItemList :items="visibleItems" :saving="saving" empty="No matching items." @favorite="(item, saved) => act('favorite', item, saved)" />
    </RequestState>
  </section>
</template>
