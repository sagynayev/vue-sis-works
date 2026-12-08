import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useBookFilters(books) {
  const route = useRoute()
  const router = useRouter()
  const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
  const category = ref(typeof route.query.category === 'string' ? route.query.category : '')

  watch([search, category], ([q, selected], _, onCleanup) => {
    const timer = setTimeout(() => router.replace({
      query: { q: q || undefined, category: selected || undefined },
    }), 200)
    onCleanup(() => clearTimeout(timer))
  })
  watch(() => route.query, (query) => {
    if (route.name !== 'catalog') return
    search.value = typeof query.q === 'string' ? query.q : ''
    category.value = typeof query.category === 'string' ? query.category : ''
  })

  const categories = computed(() => [...new Set(books.value.map((book) => book.category))].sort())
  const visibleBooks = computed(() => {
    const term = search.value.trim().toLowerCase()
    return books.value.filter((book) =>
      (!category.value || book.category === category.value) &&
      (book.title.toLowerCase().includes(term) || book.author.toLowerCase().includes(term)),
    )
  })
  return { search, category, categories, visibleBooks }
}
