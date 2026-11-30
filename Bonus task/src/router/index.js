import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../store/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/chats' },
    { path: '/login', component: () => import('../views/LoginView.vue') },
    { path: '/chats', component: () => import('../views/ChatView.vue'), meta: { protected: true } },
    { path: '/chats/:id', component: () => import('../views/ChatView.vue'), meta: { protected: true } },
    { path: '/:pathMatch(.*)*', component: () => import('../views/NotFoundView.vue') }
  ]
});

router.beforeEach(async to => {
  const auth = useAuthStore();
  if (to.meta.protected && !await auth.check()) return '/login';
  if (to.path === '/login' && await auth.check()) return '/chats';
});

export default router;
