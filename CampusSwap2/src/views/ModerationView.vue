<script setup>
import { Modal as AModal, Popconfirm as APopconfirm } from 'ant-design-vue'
import { computed, onMounted, ref } from 'vue'
import PageHeading from '../components/PageHeading.vue'
import RequestState from '../components/RequestState.vue'
import StatGrid from '../components/StatGrid.vue'
import ItemPhoto from '../components/ItemPhoto.vue'
import { useItemsStore, statusLabels } from '../store/items'
import { useModerationStore } from '../store/moderation'
import { useRequest } from '../composables/useRequest'

const items = useItemsStore()
const moderator = useModerationStore()
const request = useRequest()
const actionRequest = useRequest()
const { loading, error } = request
const { loading: acting, error: actionError } = actionRequest
const tab = ref('listings')
const tabs = [
  { value: 'listings', label: 'Listings' },
  { value: 'students', label: 'Students' },
  { value: 'reports', label: 'Reports' },
]
const search = ref('')
const hideOpen = ref(false)
const selected = ref(null)
const reason = ref('')
const stats = computed(() => moderator.stats ? [
  { label: 'Students', value: moderator.stats.students },
  { label: 'Pending approvals', value: moderator.stats.pending },
  { label: 'Active listings', value: moderator.stats.active },
  { label: 'Items collected', value: moderator.stats.collected },
  { label: 'Hidden listings', value: moderator.stats.hidden },
  { label: 'Open reports', value: moderator.stats.reports },
] : [])
const displayedItems = computed(() => {
  const query = search.value.toLowerCase().trim()
  return items.moderation.filter(item => (item.title + ' ' + item.ownerName).toLowerCase().includes(query))
})

function load() {
  return request.run(() => Promise.all([
    items.loadList('moderation'),
    moderator.loadStats(),
    moderator.loadUsers(),
    moderator.loadReports(),
  ]))
}
function perform(action) {
  return actionRequest.run(async () => {
    await action()
    await load()
  })
}
function openHide(item) {
  selected.value = item
  reason.value = ''
  actionError.value = ''
  hideOpen.value = true
}
function hide() {
  if (!reason.value.trim()) {
    actionError.value = 'Enter a reason to hide this listing.'
    return
  }
  return actionRequest.run(
    () => moderator.setVisibility(selected.value.id, true, reason.value),
    async () => { hideOpen.value = false; await load() },
  )
}
function changeMembership(user, status) {
  return perform(() => moderator.changeMembership(user.id, status))
}
function setTab(value) {
  tab.value = value
  actionError.value = ''
}
onMounted(load)
</script>

<template>
  <PageHeading title="Moderation" description="Review campus membership, listings and student reports.">
    <a-button :loading="loading" @click="load">Refresh</a-button>
  </PageHeading>
  <a-alert v-if="actionError && !hideOpen" type="error" class="notice" :message="actionError" show-icon />
  <RequestState :loading="loading" :error="error" @retry="load">
    <StatGrid :stats="stats" />
    <div class="moderation-panel panel">
      <div class="tabs" aria-label="Moderation sections">
        <button v-for="entry in tabs" :key="entry.value" type="button" :aria-pressed="tab === entry.value"
          :class="{ active: tab === entry.value }" @click="setTab(entry.value)">{{ entry.label }}</button>
      </div>
      <template v-if="tab === 'listings'">
        <div class="table-toolbar">
          <h2>All listings</h2>
          <a-input v-model:value="search" placeholder="Search listing or student" aria-label="Search listings" allow-clear />
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Item</th><th>Owner</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="item in displayedItems" :key="item.id">
                <td>
                  <router-link class="table-item" :to="{ name: 'item', params: { id: item.id } }">
                    <ItemPhoto :item="item" /><span>{{ item.title }}</span>
                  </router-link>
                  <p v-if="item.hiddenReason" class="field-help">{{ item.hiddenReason }}</p>
                </td>
                <td>{{ item.ownerName }}</td>
                <td><span class="status-label" :class="item.hidden ? 'hidden' : item.status">{{ item.hidden ? 'Hidden' : statusLabels[item.status] }}</span></td>
                <td>
                  <div class="table-actions">
                    <a-button v-if="!item.hidden" size="small" :disabled="acting" @click="openHide(item)">Hide</a-button>
                    <a-button v-else size="small" :disabled="acting" @click="perform(() => moderator.setVisibility(item.id, false))">Restore</a-button>
                    <a-popconfirm title="Delete this listing permanently?" ok-text="Delete" cancel-text="Cancel"
                      @confirm="perform(() => items.remove(item.id))">
                      <a-button size="small" danger :disabled="acting">Delete</a-button>
                    </a-popconfirm>
                  </div>
                </td>
              </tr>
              <tr v-if="!displayedItems.length"><td colspan="4" class="table-empty">No matching listings.</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template v-else-if="tab === 'students'">
        <div class="table-toolbar">
          <div><h2>Student accounts</h2><p class="panel-description">Approve accounts after confirming campus membership outside the platform.</p></div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Name</th><th>University email</th><th>Membership</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="user in moderator.users" :key="user.id">
                <td>{{ user.name }}</td><td>{{ user.email }}</td>
                <td><span class="status-label" :class="user.membership">{{ user.membership === 'verified' ? 'Approved' : user.membership === 'pending' ? 'Pending' : 'Rejected' }}</span></td>
                <td>
                  <div class="table-actions">
                    <a-button v-if="user.membership !== 'verified'" size="small" type="primary" :disabled="acting" @click="changeMembership(user, 'verified')">Approve</a-button>
                    <a-popconfirm v-if="user.membership !== 'rejected'" title="Reject this campus membership?" ok-text="Reject" cancel-text="Cancel"
                      @confirm="changeMembership(user, 'rejected')">
                      <a-button size="small" :disabled="acting">Reject</a-button>
                    </a-popconfirm>
                  </div>
                </td>
              </tr>
              <tr v-if="!moderator.users.length"><td colspan="4" class="table-empty">No student accounts.</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template v-else>
        <div class="table-toolbar"><h2>Listing reports</h2></div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Listing</th><th>Reported by</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="report in moderator.reports" :key="report.id">
                <td><router-link :to="{ name: 'item', params: { id: report.itemId } }">{{ report.title }}</router-link></td>
                <td>{{ report.reporterName }}</td><td>{{ report.reason }}</td>
                <td><span class="status-label" :class="report.status === 'open' ? 'pending' : 'verified'">{{ report.status === 'open' ? 'Open' : 'Resolved' }}</span></td>
                <td><a-button v-if="report.status === 'open'" size="small" :disabled="acting" @click="perform(() => moderator.resolveReport(report.id))">Resolve</a-button></td>
              </tr>
              <tr v-if="!moderator.reports.length"><td colspan="5" class="table-empty">No reports yet.</td></tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </RequestState>
  <a-modal v-model:open="hideOpen" title="Hide listing" ok-text="Hide listing" :confirm-loading="acting" @ok="hide">
    <p>{{ selected?.title }} will be removed from the public catalog.</p>
    <a-alert v-if="actionError" class="notice" type="error" :message="actionError" />
    <label for="hide-reason">Reason for hiding</label>
    <a-textarea id="hide-reason" v-model:value="reason" :rows="4" :maxlength="250" class="modal-field" />
  </a-modal>
</template>
