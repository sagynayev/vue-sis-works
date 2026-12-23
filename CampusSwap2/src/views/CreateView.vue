<script setup>
import { Form as AForm, FormItem as AFormItem } from 'ant-design-vue'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { categories, conditions, useItemsStore } from '../store/items'
import { useAuthStore } from '../store/auth'
import { useRequest } from '../composables/useRequest'
import RequestState from '../components/RequestState.vue'
import PageHeading from '../components/PageHeading.vue'
import PhotoUpload from '../components/PhotoUpload.vue'

const route = useRoute()
const router = useRouter()
const store = useItemsStore()
const auth = useAuthStore()
const editing = computed(() => route.name === 'edit')
const listing = reactive({ title: '', category: undefined, condition: undefined, description: '', pickup: '' })
const existingPhoto = ref('')
const image = ref('')
const processing = ref(false)
const photoError = ref('')
const loaded = ref(false)
const { loading, error, run } = useRequest()
const detailsRequest = useRequest()
const { loading: fetching, error: fetchError } = detailsRequest

function reset() {
  Object.assign(listing, { title: '', category: undefined, condition: undefined, description: '', pickup: '' })
  existingPhoto.value = ''
  image.value = ''
  photoError.value = ''
  error.value = ''
  loaded.value = false
}

async function load() {
  reset()
  if (!editing.value) {
    loaded.value = true
    return
  }
  await detailsRequest.run(async () => {
    const item = await store.loadItem(route.params.id)
    if (item.ownerId !== auth.user?.id) throw new Error('Only the owner can edit this listing.')
    if (item.status !== 'available' || item.hidden) throw new Error('Only visible, available listings can be edited.')
    return item
  }, item => {
    Object.assign(listing, { title: item.title, category: item.category, condition: item.condition, description: item.description, pickup: item.pickup })
    existingPhoto.value = item.imageUrl
    loaded.value = true
  })
}

watch(() => [route.name, route.params.id], load, { immediate: true })
watch(image, () => { photoError.value = '' })

function submit() {
  if (processing.value || !loaded.value) return
  if (!image.value && !existingPhoto.value) {
    photoError.value = 'Choose a photo before publishing.'
    return
  }
  const values = { ...listing, ...(image.value ? { image: image.value } : {}) }
  return run(
    () => editing.value ? store.updateItem(route.params.id, values) : store.createItem(values),
    ({ id }) => router.push({ name: 'item', params: { id } }),
  )
}
</script>

<template>
  <router-link class="back-link" to="/my-items">My listings</router-link>
  <PageHeading :title="editing ? 'Edit listing' : 'New listing'"
    :description="editing ? 'Update the information about your item.' : 'Give another student something you no longer need.'" />
  <a-alert v-if="!auth.isVerified" class="notice" type="warning" message="Your university membership is awaiting confirmation."
    description="Visit your profile to check the approval status before publishing." show-icon />
  <router-link v-if="!auth.isVerified" class="button-link" to="/profile">View profile</router-link>
  <RequestState v-else :loading="fetching" :error="fetchError" @retry="load">
    <a-form v-if="loaded" :model="listing" layout="vertical" :required-mark="false" @finish="submit">
      <div class="listing-form">
        <section class="panel photo-panel">
          <h2>Item photo</h2>
          <PhotoUpload v-model="image" :existing="existingPhoto" @busy="processing = $event" />
          <p v-if="photoError" class="field-error" role="alert">{{ photoError }}</p>
        </section>
        <section class="panel">
          <h2>Item details</h2>
          <a-alert v-if="error" class="notice" type="error" :message="error" show-icon />
          <a-form-item name="title" label="Title" :rules="[{ required: true, whitespace: true, max: 100, message: 'Enter a title up to 100 characters.' }]">
            <a-input v-model:value="listing.title" :maxlength="100" placeholder="e.g. Calculus textbook" />
          </a-form-item>
          <div class="form-grid">
            <a-form-item name="category" label="Category" :rules="[{ required: true, message: 'Choose a category.' }]">
              <a-select v-model:value="listing.category" placeholder="Select category">
                <a-select-option v-for="category in categories" :key="category" :value="category">{{ category }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item name="condition" label="Condition" :rules="[{ required: true, message: 'Choose the condition.' }]">
              <a-select v-model:value="listing.condition" placeholder="Select condition">
                <a-select-option v-for="condition in conditions" :key="condition" :value="condition">{{ condition }}</a-select-option>
              </a-select>
            </a-form-item>
          </div>
          <a-form-item name="description" label="Description" :rules="[{ required: true, whitespace: true, max: 1000, message: 'Enter a description up to 1000 characters.' }]">
            <a-textarea v-model:value="listing.description" :rows="4" :maxlength="1000" placeholder="Describe the item and its condition." />
          </a-form-item>
          <a-form-item name="pickup" label="Campus pickup point" :rules="[{ required: true, whitespace: true, max: 100, message: 'Enter a campus pickup point.' }]">
            <a-input v-model:value="listing.pickup" :maxlength="100" placeholder="e.g. Library entrance" />
          </a-form-item>
          <div class="form-actions">
            <a-button @click="router.push({ name: 'mine' })">Cancel</a-button>
            <a-button type="primary" html-type="submit" :loading="loading" :disabled="processing">
              {{ editing ? 'Save changes' : 'Publish listing' }}
            </a-button>
          </div>
        </section>
      </div>
    </a-form>
  </RequestState>
</template>
