<script setup>
import { ref } from 'vue'

const props = defineProps({ modelValue: String, existing: String })
const emit = defineEmits(['update:modelValue', 'busy'])
const error = ref('')
const processing = ref(false)

async function choose(event) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  error.value = ''
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    error.value = 'Choose a JPEG, PNG or WebP file up to 12 MB.'
    return
  }
  processing.value = true
  emit('busy', true)
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.85)
    if (data.length > 4 * 1024 * 1024) throw new Error('Image too large')
    emit('update:modelValue', data)
  } catch {
    error.value = 'Could not read this photo. Try another file.'
  } finally {
    bitmap?.close()
    processing.value = false
    emit('busy', false)
  }
}
</script>

<template>
  <div class="photo-upload">
    <div class="upload-preview">
      <img v-if="modelValue || existing" :src="modelValue || existing" alt="Listing photo preview" />
      <div v-else class="upload-placeholder">Add a photo of your item</div>
    </div>
    <div class="upload-controls">
      <label class="button-link file-label" :class="{ disabled: processing }">
        {{ processing ? 'Preparing photo' : modelValue || existing ? 'Replace photo' : 'Choose photo' }}
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Listing photo" :disabled="processing" @change="choose" />
      </label>
      <a-button v-if="modelValue" :disabled="processing" @click="emit('update:modelValue', '')">Reset photo</a-button>
    </div>
    <p class="field-help">JPEG, PNG or WebP. Choose a clear photo of the actual item.</p>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>
