import { ref } from 'vue'

export function useRequest() {
  const loading = ref(false)
  const error = ref('')
  let latest = 0

  async function run(action, onSuccess) {
    const request = ++latest
    loading.value = true
    error.value = ''
    try {
      const result = await action()
      if (request === latest) await onSuccess?.(result)
    } catch (cause) {
      if (request === latest) error.value = cause.userMessage || cause.message
    } finally {
      if (request === latest) loading.value = false
    }
  }

  return { loading, error, run }
}
