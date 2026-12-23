import { useItemsStore } from '../store/items'
import { useRequest } from './useRequest'

export function useItemActions(onSuccess) {
  const store = useItemsStore()
  const { loading, error, run } = useRequest()

  function act(action, item, value) {
    return run(() => store[action](item.id, value), result => onSuccess?.(result, action))
  }

  return { loading, error, act }
}
