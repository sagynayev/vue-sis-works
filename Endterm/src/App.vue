<script setup>
import { getCurrentInstance, onMounted, ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { router } from './router'
import RequestState from './components/RequestState.vue'
import { useAuthStore } from './store/auth'
import { useLibraryStore } from './store/library'
import { useRequest } from './composables/useRequest'

const app = getCurrentInstance().appContext.app
const auth = useAuthStore()
const library = useLibraryStore()
const ready = ref(false)
const startup = useRequest()
const signout = useRequest()
const { loading, error } = startup
const { loading: signingOut, error: signoutError } = signout

async function start() {
  await startup.run(async () => {
    if (auth.token) await auth.restore()
    app.use(router)
    await router.isReady()
  }, () => { ready.value = true })
}

function logout() {
  return signout.run(() => auth.logout(), async () => {
    library.shelf = {}
    await router.push({ name: 'catalog' })
  })
}

onMounted(start)
</script>

<template>
  <a-config-provider :theme="{ token: { fontFamily: 'Arial, sans-serif' } }">
    <template v-if="ready">
      <header class="site-header">
        <div class="shell header-inner">
          <RouterLink class="brand" :to="{ name: 'catalog' }">Online Library</RouterLink>
          <nav aria-label="Main navigation">
            <RouterLink :to="{ name: 'catalog' }">Catalog</RouterLink>
            <RouterLink v-if="auth.user" :to="{ name: 'shelf' }">My shelf</RouterLink>
            <RouterLink v-if="auth.isAdmin" :to="{ name: 'admin' }">Add books</RouterLink>
            <RouterLink v-if="!auth.user" :to="{ name: 'login' }">Sign in</RouterLink>
            <a-button v-else size="small" :loading="signingOut" @click="logout">Sign out</a-button>
          </nav>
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
