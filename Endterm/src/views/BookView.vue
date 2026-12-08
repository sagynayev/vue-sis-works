<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import RequestState from '../components/RequestState.vue'
import { useRequest } from '../composables/useRequest'
import { useAuthStore } from '../store/auth'
import { readingStatuses, useLibraryStore } from '../store/library'

const route = useRoute()
const auth = useAuthStore()
const library = useLibraryStore()
const book = ref(null)
const entry = computed(() => library.shelf[book.value?.id] || { favorite: false, status: null })
const { loading, error, run } = useRequest()
const { loading: saving, error: saveError, run: save } = useRequest()

function load() {
  return run(async () => {
    const result = await library.loadBook(route.params.id)
    if (auth.user) await library.loadShelf()
    return result
  }, (result) => { book.value = result })
}

function update(changes) {
  return save(() => library.saveEntry(book.value.id, { ...entry.value, ...changes }))
}

watch(() => route.params.id, (id) => { if (id) load() }, { immediate: true })
</script>

<template>
  <router-link class="back" :to="{ name: 'catalog' }">← Catalog</router-link>
  <RequestState :loading="loading" :error="error" @retry="load">
    <article v-if="book" class="detail">
      <a-tag>{{ book.category }}</a-tag>
      <h1>{{ book.title }}</h1>
      <p class="byline">{{ book.author }} · {{ book.year }}</p>
      <p>{{ book.description }}</p>
      <p v-if="book.readingUrl">
        <a :href="book.readingUrl" target="_blank" rel="noopener noreferrer">Read on Project Gutenberg</a>
      </p>
      <template v-if="auth.user">
        <div class="book-actions">
          <a-button :type="entry.favorite ? 'default' : 'primary'" :disabled="saving" @click="update({ favorite: !entry.favorite })">
            {{ entry.favorite ? 'Remove from favorites' : 'Add to favorites' }}
          </a-button>
          <label for="reading-status">Reading status</label>
          <a-select id="reading-status" :value="entry.status ?? ''" :disabled="saving" @change="(status) => update({ status: status || null })">
            <a-select-option value="">No reading status</a-select-option>
            <a-select-option v-for="status in readingStatuses" :key="status" :value="status">{{ status }}</a-select-option>
          </a-select>
          <a-spin v-if="saving" size="small" />
        </div>
        <a-alert v-if="saveError" class="notice" type="error" :message="saveError" show-icon />
      </template>
      <router-link v-else :to="{ name: 'login', query: { next: route.fullPath } }">Sign in to save this book</router-link>
    </article>
  </RequestState>
</template>
