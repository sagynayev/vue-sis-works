import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../store/auth'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'catalog', component: () => import('../views/CatalogView.vue') },
    { path: '/books/:id', name: 'book', component: () => import('../views/BookView.vue') },
    { path: '/shelf', name: 'shelf', component: () => import('../views/ShelfView.vue'), meta: { requiresAuth: true } },
    { path: '/login', name: 'login', component: () => import('../views/AuthView.vue') },
    { path: '/register', name: 'register', component: () => import('../views/AuthView.vue') },
    { path: '/admin', name: 'admin', component: () => import('../views/AdminView.vue'), meta: { requiresAuth: true, role: 'admin' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.user) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.role && auth.user?.role !== to.meta.role) return { name: 'catalog' }
  if (auth.user && ['login', 'register'].includes(to.name)) return { name: 'catalog' }
})
