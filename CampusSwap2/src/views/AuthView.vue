<script setup>
import { Form as AForm, FormItem as AFormItem } from 'ant-design-vue'
import { computed, reactive, watch, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth'
import { useRequest } from '../composables/useRequest'
import { api } from '../actions/api'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const registering = computed(() => route.name === 'register')
const details = reactive({ name: '', email: '', password: '' })
const { loading, error, run } = useRequest()
const domainsRequest = useRequest()
const domains = ref([])
const { loading: loadingDomains, error: domainError } = domainsRequest

function loadDomains() {
  return domainsRequest.run(async () => {
    const { data } = await api.get('/config')
    domains.value = data.emailDomains
  })
}

watch(() => route.name, () => {
  details.password = ''
  error.value = ''
  if (registering.value) loadDomains()
}, { immediate: true })

function submit(values) {
  const next = route.query.next
  const safeNext = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
  const destination = registering.value ? '/profile' : safeNext ? next : '/'
  return run(
    () => auth.authenticate(registering.value ? 'register' : 'login', values),
    () => router.replace(destination),
  )
}
</script>

<template>
  <div class="auth-layout">
    <div class="auth-aside">
      <h1>{{ registering ? 'Make room for something useful.' : 'Welcome back.' }}</h1>
      <p>{{ registering ? 'Join your campus community and give study essentials a second life.' : 'Sign in to share, reserve and save items from your student community.' }}</p>
      <img src="/images/notebooks.webp" alt="A stack of notebooks" />
    </div>
    <section class="panel auth-panel">
      <h2>{{ registering ? 'Create an account' : 'Sign in' }}</h2>
      <p class="panel-description">{{ registering ? 'New accounts are reviewed by a campus moderator.' : 'Enter your email and password.' }}</p>
      <a-alert v-if="error" class="notice" type="error" :message="error" show-icon />
      <a-form :key="route.name" :model="details" layout="vertical" :required-mark="false" @finish="submit">
        <a-form-item v-if="registering" name="name" label="Full name" :rules="[{ required: true, whitespace: true, max: 60, message: 'Enter your full name.' }]">
          <a-input v-model:value="details.name" autocomplete="name" placeholder="Your name" />
        </a-form-item>
        <a-form-item name="email" :label="registering ? 'University email' : 'Email'" :rules="[{ required: true, type: 'email', message: 'Enter a valid email address.' }]">
          <a-input v-model:value="details.email" autocomplete="email" placeholder="name@example.edu" />
        </a-form-item>
        <div v-if="registering" class="domain-note">
          <span v-if="loadingDomains">Loading university domains</span>
          <span v-else-if="domains.length">Accepted: {{ domains.map(domain => '@' + domain).join(', ') }}</span>
          <span v-else-if="domainError">{{ domainError }} <button class="text-control" @click.prevent="loadDomains">Retry</button></span>
        </div>
        <a-form-item name="password" label="Password" :rules="[{ required: true, min: 6, max: 128, message: 'Enter a password of 6 to 128 characters.' }]">
          <a-input-password v-model:value="details.password" :autocomplete="registering ? 'new-password' : 'current-password'" placeholder="At least 6 characters" />
        </a-form-item>
        <a-button type="primary" block html-type="submit" :loading="loading">{{ registering ? 'Create account' : 'Sign in' }}</a-button>
      </a-form>
      <div class="auth-alternate">
        <span>{{ registering ? 'Already a member?' : 'New to Campus Swap?' }}</span>
        <router-link :to="{ name: registering ? 'login' : 'register', query: route.query }">
          {{ registering ? 'Sign in' : 'Create an account' }}
        </router-link>
      </div>
    </section>
  </div>
</template>
