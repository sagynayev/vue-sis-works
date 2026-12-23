import { computed, ref, watch } from 'vue'

export function useItemFilters(items) {
  const search = ref('')
  const query = ref('')
  const category = ref('')
  const status = ref('')
  const sort = ref('newest')

  watch(search, (value, _, onCleanup) => {
    const timer = setTimeout(() => { query.value = value.trim().toLowerCase() }, 200)
    onCleanup(() => clearTimeout(timer))
  })

  const visibleItems = computed(() => {
    const filtered = items.value.filter(item => {
      const matchesSearch = (item.title + ' ' + item.description + ' ' + item.pickup).toLowerCase().includes(query.value)
      return matchesSearch && (!category.value || item.category === category.value) &&
        (!status.value || item.status === status.value)
    })
    if (sort.value === 'title') return filtered.sort((a, b) => a.title.localeCompare(b.title))
    if (sort.value === 'oldest') return filtered.sort((a, b) => a.id - b.id)
    return filtered.sort((a, b) => b.id - a.id)
  })

  return { search, category, status, sort, visibleItems }
}
