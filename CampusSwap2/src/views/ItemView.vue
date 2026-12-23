<script setup>
import { ref, watch, computed } from 'vue'
import { Modal as AModal } from 'ant-design-vue'
import { useRoute, useRouter } from 'vue-router'
import ItemActions from '../components/ItemActions.vue'
import ItemPhoto from '../components/ItemPhoto.vue'
import RequestState from '../components/RequestState.vue'
import { useItemsStore, statusLabels } from '../store/items'
import { useAuthStore } from '../store/auth'
import { useRequest } from '../composables/useRequest'
import { useItemActions } from '../composables/useItemActions'

const route = useRoute()
const router = useRouter()
const store = useItemsStore()
const auth = useAuthStore()
const item = ref(null)
const { loading, error, run } = useRequest()
const reportOpen = ref(false)
const reportReason = ref('')
const reported = ref(false)
const reportRequest = useRequest()
const { loading: reporting, error: reportError } = reportRequest
const owns = computed(() => item.value?.ownerId === auth.user?.id)
const canSave = computed(() => auth.user && item.value && !item.value.hidden &&
  (item.value.status !== 'collected' || item.value.isFavorite))

const { loading: saving, error: actionError, act } = useItemActions((result, action) => {
  if (action === 'remove') return router.push({ name: 'catalog' })
  if (String(result.id) === route.params.id) item.value = result
})

function load() {
  return run(() => store.loadItem(route.params.id), result => { item.value = result })
}

watch(() => [route.params.id, auth.user?.id], ([id]) => {
  reported.value = false
  reportOpen.value = false
  if (id) load()
}, { immediate: true })

function submitReport() {
  if (!reportReason.value.trim()) {
    reportError.value = 'Enter a reason for the report.'
    return
  }
  return reportRequest.run(() => store.report(item.value.id, reportReason.value), () => {
    reportOpen.value = false
    reported.value = true
    reportReason.value = ''
  })
}
</script>

<template>
  <router-link class="back-link" to="/">Back to browse</router-link>
  <RequestState :loading="loading" :error="error" @retry="load">
    <article v-if="item" class="detail-layout">
      <div class="detail-photo"><ItemPhoto :item="item" eager /></div>
      <div class="detail-content">
        <div class="detail-meta">
          <span>{{ item.category }}</span>
          <span class="status-label" :class="item.hidden ? 'hidden' : item.status">{{ item.hidden ? 'Hidden' : statusLabels[item.status] }}</span>
        </div>
        <h1>{{ item.title }}</h1>
        <div class="detail-price">Free</div>
        <p class="detail-description">{{ item.description }}</p>
        <dl class="details">
          <dt>Condition</dt><dd>{{ item.condition }}</dd>
          <dt>Shared by</dt><dd>{{ item.ownerName }}</dd>
          <dt>Pickup point</dt><dd>{{ item.pickup }}</dd>
          <template v-if="item.contact">
            <dt>Contact</dt><dd>{{ item.contact.name }}<br /><a :href="'mailto:' + item.contact.email">{{ item.contact.email }}</a></dd>
          </template>
        </dl>
        <a-alert v-if="item.hiddenReason" class="notice" type="warning" :message="item.hiddenReason" show-icon />
        <a-alert v-if="actionError" class="notice" type="error" :message="actionError" show-icon />
        <div v-if="auth.user && !auth.isVerified && item.status === 'available'" class="membership-note">
          Membership approval is required before reserving items. <router-link to="/profile">Check status</router-link>
        </div>
        <div class="detail-actions">
          <ItemActions :item="item" :loading="saving" @action="act" />
          <a-button v-if="canSave" :disabled="saving" :aria-pressed="item.isFavorite"
            @click="act('favorite', item, !item.isFavorite)">{{ item.isFavorite ? 'Remove from saved' : 'Save item' }}</a-button>
          <router-link v-if="!auth.user && item.status === 'available'" class="primary-link"
            :to="{ name: 'login', query: { next: route.fullPath } }">Sign in to reserve</router-link>
        </div>
        <p v-if="reported" class="success-note" role="status">Report submitted to the moderator.</p>
        <button v-if="auth.isVerified && !owns && !item.hidden && !reported" class="report-link"
          @click="reportReason = ''; reportError = ''; reportOpen = true">Report listing</button>
      </div>
    </article>
  </RequestState>
  <a-modal v-model:open="reportOpen" title="Report listing" ok-text="Submit report" :confirm-loading="reporting" @ok="submitReport">
    <a-alert v-if="reportError" class="notice" type="error" :message="reportError" />
    <label for="report-reason">Why should this listing be reviewed?</label>
    <a-textarea id="report-reason" v-model:value="reportReason" :rows="4" :maxlength="250" class="modal-field" />
  </a-modal>
</template>
