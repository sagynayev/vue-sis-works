<script setup>
import PageHeading from './PageHeading.vue'
import ItemFilters from './ItemFilters.vue'
import ItemList from './ItemList.vue'
import ItemActions from './ItemActions.vue'
import RequestState from './RequestState.vue'
import { useItemCollection } from '../composables/useItemCollection'
import { useItemFilters } from '../composables/useItemFilters'
import { useItemActions } from '../composables/useItemActions'

const props = defineProps({ kind: String, title: String, description: String, empty: String })
const { items, loading, error, load } = useItemCollection(props.kind)
const { search, category, status, sort, visibleItems } = useItemFilters(items)
const { loading: saving, error: actionError, act } = useItemActions((_, action) => {
  if (action !== 'favorite') return load()
})
</script>

<template>
  <PageHeading :title="title" :description="description"><slot /></PageHeading>
  <a-alert v-if="actionError" class="notice" type="error" :message="actionError" show-icon />
  <RequestState :loading="loading" :error="error" @retry="load">
    <ItemFilters v-model:search="search" v-model:category="category" v-model:status="status" v-model:sort="sort" />
    <p class="result-count">{{ visibleItems.length }} {{ visibleItems.length === 1 ? 'listing' : 'listings' }}</p>
    <ItemList :items="visibleItems" :empty="empty" :saving="saving" @favorite="(item, saved) => act('favorite', item, saved)">
      <template v-if="kind !== 'favorites'" #actions="{ item }">
        <ItemActions :item="item" :loading="saving" :mode="kind" @action="act" />
      </template>
    </ItemList>
  </RequestState>
</template>
