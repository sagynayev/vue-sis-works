<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRequest } from '../composables/useRequest'
import { useAuthStore } from '../store/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const registering = computed(() => route.name === 'register')
const credentials = reactive({ email: '', password: '' })
const { loading, error, run } = useRequest()
const rules = {
  email: [{ required: true, type: 'email', message: 'Enter a valid email.' }],
  password: [{ required: true, min: 6, max: 128, message: 'Enter a password of 6–128 characters.' }],
}

watch(() => route.name, () => {
  credentials.password = ''
  error.value = ''
})

function submit(values) {
  const next = route.query.next
  const destination = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/'
  return run(() => auth.authenticate(registering.value ? 'register' : 'login', values), () => router.replace(destination))
}
</script>

<template>
  <section class="form-panel">
    <h1>{{ registering ? 'Create an account' : 'Sign in' }}</h1>
    <a-alert v-if="error" class="notice" type="error" :message="error" show-icon />
    <a-form :key="route.name" :model="credentials" :rules="rules" layout="vertical" @finish="submit">
      <a-form-item name="email" label="Email">
        <a-input v-model:value="credentials.email" autocomplete="email" />
      </a-form-item>
      <a-form-item name="password" label="Password">
        <a-input-password v-model:value="credentials.password" :autocomplete="registering ? 'new-password' : 'current-password'" />
      </a-form-item>
      <a-button type="primary" html-type="submit" :loading="loading">{{ registering ? 'Register' : 'Sign in' }}</a-button>
    </a-form>
    <router-link v-if="!loading" class="form-link" :to="{ name: registering ? 'login' : 'register', query: route.query }">
      {{ registering ? 'Already have an account? Sign in' : 'New to the library? Register' }}
    </router-link>
  </section>
</template>
