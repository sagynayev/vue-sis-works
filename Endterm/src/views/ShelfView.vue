<script setup>
import { computed, onMounted, ref } from 'vue'
import BookGrid from '../components/BookGrid.vue'
import RequestState from '../components/RequestState.vue'
import { useRequest } from '../composables/useRequest'
import { useLibraryStore } from '../store/library'

const library = useLibraryStore()
const tab = ref('favorites')
const visibleBooks = computed(() => (library.books || []).filter(({ id }) => {
  const entry = library.shelf[id]
  return tab.value === 'favorites' ? entry?.favorite : entry?.status
}))
const { loading, error, run } = useRequest()
const load = () => run(() => Promise.all([library.loadBooks(), library.loadShelf()]))

onMounted(load)
</script>

<template>
  <h1>My shelf</h1>
  <RequestState :loading="loading" :error="error" @retry="load">
    <a-tabs v-model:active-key="tab">
      <a-tab-pane key="favorites" tab="Favorites" />
      <a-tab-pane key="reading" tab="Reading list" />
    </a-tabs>
    <BookGrid :books="visibleBooks" :empty="tab === 'favorites' ? 'You have no favorites yet.' : 'Set a reading status on a book to see it here.'">
      <template #footer="{ book }">
        <a-tag v-if="library.shelf[book.id].status" color="green">{{ library.shelf[book.id].status }}</a-tag>
      </template>
    </BookGrid>
  </RequestState>
</template>
