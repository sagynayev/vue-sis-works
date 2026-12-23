import { computed, onMounted } from 'vue'
import { useItemsStore } from '../store/items'
import { useRequest } from './useRequest'

export function useItemCollection(kind) {
  const store = useItemsStore()
  const items = computed(() => store[kind])
  const { loading, error, run } = useRequest()
  const load = () => run(() => store.loadList(kind))

  onMounted(load)

  return { items, loading, error, load }
}
