<script setup>
import { getCurrentInstance, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { router } from './router'
import RequestState from './components/RequestState.vue'
import { useAuthStore } from './store/auth'
import { useItemsStore } from './store/items'
import { useModerationStore } from './store/moderation'
import { useRequest } from './composables/useRequest'

const app = getCurrentInstance().appContext.app
const auth = useAuthStore()
const items = useItemsStore()
const moderation = useModerationStore()
const ready = ref(false)
const startup = useRequest()
const signout = useRequest()
const { loading, error } = startup
const { loading: signingOut, error: signoutError } = signout

const theme = {
  token: {
    colorPrimary: '#34513f',
    colorLink: '#34513f',
    colorText: '#20251f',
    colorTextSecondary: '#666d63',
    colorBorder: '#dcded5',
    colorBgContainer: '#ffffff',
    colorBgLayout: '#f7f7f3',
    borderRadius: 8,
    controlHeight: 42,
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 14,
  },
}

async function start() {
  await startup.run(async () => {
    if (auth.token) await auth.restore()
    app.use(router)
    await router.isReady()
  }, () => { ready.value = true })
}

function clearStores() {
  items.$reset()
  moderation.$reset()
}

function logout() {
  return signout.run(() => auth.logout(), async () => {
    clearStores()
    await router.push({ name: 'catalog' })
  })
}

function expired() {
  auth.clear()
  clearStores()
  if (ready.value) router.replace({ name: 'login', query: { next: router.currentRoute.value.fullPath } })
}

onMounted(() => {
  window.addEventListener('session-expired', expired)
  start()
})
onUnmounted(() => window.removeEventListener('session-expired', expired))
</script>

<template>
  <a-config-provider :theme="theme">
    <template v-if="ready">
      <header class="header">
        <div class="shell header-inner">
          <RouterLink class="brand" to="/">campus<span>swap.</span></RouterLink>
          <nav class="main-nav" aria-label="Main navigation">
            <RouterLink to="/">Browse</RouterLink>
            <template v-if="auth.user">
              <RouterLink to="/my-items">My listings</RouterLink>
              <RouterLink to="/reservations">Reservations</RouterLink>
              <RouterLink to="/favorites">Saved</RouterLink>
              <RouterLink v-if="auth.isModerator" to="/moderation">Moderation</RouterLink>
            </template>
          </nav>
          <div class="account-nav">
            <template v-if="auth.user">
              <RouterLink class="profile-link" to="/profile">{{ auth.user.name }}</RouterLink>
              <a-button size="small" :loading="signingOut" @click="logout">Sign out</a-button>
            </template>
            <template v-else>
              <RouterLink class="sign-in-link" to="/login">Sign in</RouterLink>
              <RouterLink class="header-register" to="/register">Join campus</RouterLink>
            </template>
          </div>
        </div>
      </header>
      <main class="shell content">
        <a-alert v-if="signoutError" class="notice" type="error" :message="signoutError" show-icon />
        <RouterView />
      </main>
    </template>
    <main v-else class="shell content">
      <RequestState :loading="loading" :error="error" @retry="start" />
    </main>
  </a-config-provider>
</template>
