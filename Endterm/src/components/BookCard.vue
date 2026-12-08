<script setup>
defineProps({ book: { type: Object, required: true } })
</script>

<template>
  <a-card size="small" class="book-card">
    <h2><router-link :to="{ name: 'book', params: { id: book.id } }">{{ book.title }}</router-link></h2>
    <p>{{ book.author }} · {{ book.year }}</p>
    <div class="book-meta">
      <a-tag>{{ book.category }}</a-tag>
      <slot name="footer" />
    </div>
  </a-card>
</template>
