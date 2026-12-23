import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../store/auth'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'catalog', component: () => import('../views/CatalogView.vue') },
    { path: '/items/:id', name: 'item', component: () => import('../views/ItemView.vue') },
    { path: '/create', name: 'create', component: () => import('../views/CreateView.vue'), meta: { requiresAuth: true } },
    { path: '/items/:id/edit', name: 'edit', component: () => import('../views/CreateView.vue'), meta: { requiresAuth: true } },
    { path: '/my-items', name: 'mine', component: () => import('../views/MyItemsView.vue'), meta: { requiresAuth: true } },
    { path: '/reservations', name: 'reservations', component: () => import('../views/ReservationsView.vue'), meta: { requiresAuth: true } },
    { path: '/favorites', name: 'favorites', component: () => import('../views/FavoritesView.vue'), meta: { requiresAuth: true } },
    { path: '/profile', name: 'profile', component: () => import('../views/ProfileView.vue'), meta: { requiresAuth: true } },
    { path: '/moderation', name: 'moderation', component: () => import('../views/ModerationView.vue'), meta: { requiresAuth: true, role: 'moderator' } },
    { path: '/login', name: 'login', component: () => import('../views/AuthView.vue') },
    { path: '/register', name: 'register', component: () => import('../views/AuthView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(to => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.user) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.role && auth.user?.role !== to.meta.role) return { name: 'catalog' }
  if (auth.user && ['login', 'register'].includes(to.name)) return { name: 'catalog' }
})
