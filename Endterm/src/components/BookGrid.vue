<script setup>
import BookCard from './BookCard.vue'

defineProps({ books: { type: Array, required: true }, empty: String })
</script>

<template>
  <div v-if="books.length" class="book-list">
    <BookCard v-for="book in books" :key="book.id" :book="book">
      <template #footer><slot name="footer" :book="book" /></template>
    </BookCard>
  </div>
  <p v-else class="empty-state" role="status">{{ empty }}</p>
</template>
