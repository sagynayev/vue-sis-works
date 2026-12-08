<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useRequest } from '../composables/useRequest'
import { useLibraryStore } from '../store/library'

const router = useRouter()
const library = useLibraryStore()
const book = reactive({ title: '', author: '', category: '', year: null, description: '' })
const requiredYear = [{ required: true, type: 'integer', min: 1, max: 9999 }]
const { loading, error, run } = useRequest()

function submit(values) {
  return run(() => library.addBook(values), ({ id }) => router.push({ name: 'book', params: { id } }))
}
</script>

<template>
  <section class="form-panel">
    <h1>Add a book</h1>
    <a-alert v-if="error" class="notice" type="error" :message="error" show-icon />
    <a-form :model="book" layout="vertical" @finish="submit">
      <a-form-item name="title" label="Title" :rules="[{ required: true, whitespace: true, message: 'Title is required.' }]">
        <a-input v-model:value="book.title" :maxlength="140" />
      </a-form-item>
      <a-form-item name="author" label="Author" :rules="[{ required: true, whitespace: true, message: 'Author is required.' }]">
        <a-input v-model:value="book.author" :maxlength="140" />
      </a-form-item>
      <a-form-item name="category" label="Category" :rules="[{ required: true, whitespace: true, message: 'Category is required.' }]">
        <a-input v-model:value="book.category" :maxlength="140" />
      </a-form-item>
      <a-form-item name="year" label="Publication year" :rules="requiredYear">
        <a-input-number v-model:value="book.year" :min="1" :max="9999" :precision="0" />
      </a-form-item>
      <a-form-item name="description" label="Description" :rules="[{ required: true, whitespace: true, message: 'Enter a description.' }]">
        <a-textarea v-model:value="book.description" :rows="4" :maxlength="1000" />
      </a-form-item>
      <a-button type="primary" html-type="submit" :loading="loading">Add book</a-button>
    </a-form>
  </section>
</template>
