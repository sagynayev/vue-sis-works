<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { api } from '../actions/api'
import { useRequest } from '../composables/useRequest'

const props = defineProps({ item: { type: Object, required: true }, eager: Boolean })
const failed = ref(false)
const privateUrl = ref('')
const { loading, error, run } = useRequest()
let generation = 0
const needsPrivateUrl = computed(() => props.item.hidden && props.item.imageUrl?.startsWith('/api/'))
const src = computed(() => needsPrivateUrl.value ? privateUrl.value : props.item.imageUrl)

function revoke() {
  if (privateUrl.value) URL.revokeObjectURL(privateUrl.value)
  privateUrl.value = ''
}
watch(() => [props.item.imageUrl, needsPrivateUrl.value], async ([url, isPrivate]) => {
  const request = ++generation
  failed.value = false
  revoke()
  if (url && isPrivate) {
    await run(async () => {
      const { data } = await api.get(url.slice(4), { responseType: 'blob' })
      if (request === generation) privateUrl.value = URL.createObjectURL(data)
    })
  }
}, { immediate: true })

onUnmounted(() => {
  generation++
  revoke()
})
</script>

<template>
  <div class="item-photo">
    <img v-if="src && !failed" :src="src" :alt="item.title" :loading="eager ? 'eager' : 'lazy'" @error="failed = true" />
    <div v-else class="photo-empty">
      <a-spin v-if="loading" size="small" />
      <span v-else>{{ error || failed ? 'Photo unavailable' : 'No photo' }}</span>
    </div>
  </div>
</template>
