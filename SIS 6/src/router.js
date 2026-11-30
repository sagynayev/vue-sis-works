import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from './stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/tasks' },
    { path: '/login', component: () => import('./views/LoginView.vue') },
    { path: '/tasks', component: () => import('./views/TasksView.vue'), meta: { protected: true } },
    { path: '/:pathMatch(.*)*', component: () => import('./views/NotFoundView.vue') }
  ]
});

router.beforeEach(to => {
  const auth = useAuthStore();
  if (to.meta.protected && !auth.token) return '/login';
  if (to.path === '/login' && auth.token) return '/tasks';
});

export default router;
