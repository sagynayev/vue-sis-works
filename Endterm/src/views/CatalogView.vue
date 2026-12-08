<script setup>
import { computed, onMounted } from 'vue'
import BookGrid from '../components/BookGrid.vue'
import RequestState from '../components/RequestState.vue'
import { useBookFilters } from '../composables/useBookFilters'
import { useRequest } from '../composables/useRequest'
import { useLibraryStore } from '../store/library'

const library = useLibraryStore()
const { search, category, categories, visibleBooks } = useBookFilters(computed(() => library.books || []))
const { loading, error, run } = useRequest()
const load = () => run(() => library.loadBooks())

onMounted(load)
</script>

<template>
  <h1>Book catalog</h1>
  <RequestState :loading="loading" :error="error" @retry="load">
    <div class="filters">
      <a-input v-model:value="search" aria-label="Search by title or author" placeholder="Search by title or author" allow-clear />
      <a-select v-model:value="category" aria-label="Category">
        <a-select-option value="">All categories</a-select-option>
        <a-select-option v-for="item in categories" :key="item" :value="item">{{ item }}</a-select-option>
      </a-select>
    </div>
    <BookGrid :books="visibleBooks" empty="No books match your search." />
  </RequestState>
</template>
