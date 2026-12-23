<script setup>
import { Form as AForm, FormItem as AFormItem } from 'ant-design-vue'
import { computed, onMounted, reactive } from 'vue'
import { useAuthStore } from '../store/auth'
import { useRequest } from '../composables/useRequest'
import PageHeading from '../components/PageHeading.vue'
import RequestState from '../components/RequestState.vue'
import StatGrid from '../components/StatGrid.vue'

const auth = useAuthStore()
const profile = reactive({ name: '' })
const request = useRequest()
const saveRequest = useRequest()
const { loading, error } = request
const { loading: saving, error: saveError } = saveRequest
const stats = computed(() => auth.stats ? [
  { label: 'My listings', value: auth.stats.listings },
  { label: 'Items given', value: auth.stats.given },
  { label: 'Items received', value: auth.stats.received },
  { label: 'Saved items', value: auth.stats.saved },
  { label: 'Active reservations', value: auth.stats.reservations },
] : [])

function load() {
  return request.run(() => auth.loadProfile(), () => { profile.name = auth.user?.name || '' })
}
function save(values) {
  return saveRequest.run(() => auth.updateProfile(values.name))
}

onMounted(load)
</script>

<template>
  <PageHeading title="My profile" description="Your account and activity.">
    <a-button :loading="loading" @click="load">Refresh</a-button>
  </PageHeading>
  <RequestState :loading="loading" :error="error" @retry="load">
    <StatGrid :stats="stats" />
    <div v-if="auth.user" class="profile-layout">
      <section class="panel">
        <h2>Account details</h2>
        <a-alert v-if="saveError" class="notice" type="error" :message="saveError" show-icon />
        <a-form :model="profile" layout="vertical" :required-mark="false" @finish="save">
          <a-form-item name="name" label="Display name" :rules="[{ required: true, whitespace: true, max: 60, message: 'Enter a name up to 60 characters.' }]">
            <a-input v-model:value="profile.name" :maxlength="60" />
          </a-form-item>
          <label class="field-label">Email</label>
          <p class="readonly-field">{{ auth.user.email }}</p>
          <label class="field-label">Role</label>
          <p class="readonly-field">{{ auth.user.role === 'moderator' ? 'Moderator' : 'Student' }}</p>
          <a-button type="primary" html-type="submit" :loading="saving" :disabled="profile.name.trim() === auth.user.name">Save changes</a-button>
        </a-form>
      </section>
      <section class="panel membership-panel">
        <h2>University membership</h2>
        <span class="status-label" :class="auth.user.membership">{{ auth.user.membership === 'verified' ? 'Approved' : auth.user.membership === 'pending' ? 'Pending review' : 'Not approved' }}</span>
        <p v-if="auth.user.membership === 'verified'">You can publish listings and reserve items in your campus community.</p>
        <p v-else-if="auth.user.membership === 'pending'">A moderator needs to confirm your campus membership. You can browse and save items while you wait.</p>
        <p v-else>Your membership has not been approved. Contact the campus moderator for review.</p>
        <div class="profile-links">
          <router-link to="/my-items">My listings</router-link>
          <router-link to="/reservations">Reservations</router-link>
          <router-link to="/favorites">Saved items</router-link>
        </div>
      </section>
    </div>
  </RequestState>
</template>
