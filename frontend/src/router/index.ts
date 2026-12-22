import { createRouter, createWebHashHistory } from 'vue-router';
import { useAuthStore } from '../store/authStore';

// Page components
import UserLogin from '../views/UserLogin.vue';
import AdminDashboard from '../views/AdminDashboard.vue';
import ApplicationDetail from '../views/ApplicationDetail.vue';
import StudentDashboard from '../views/StudentDashboard.vue';
import CompanyDirectory from '../views/CompanyDirectory.vue';

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: UserLogin,
      meta: { public: true },
    },
    {
      path: '/application',
      name: 'student-dashboard',
      component: StudentDashboard,
      meta: { requiresAuth: true, requiresStudent: true },
    },
    {
      path: '/application/:id',
      name: 'application-detail',
      component: ApplicationDetail,
      meta: { requiresAuth: true, requiresStudent: true },
    },
    {
      path: '/companies',
      name: 'student-company-directory',
      component: CompanyDirectory,
      meta: { requiresAuth: true, requiresStudent: true },
    },
    {
      path: '/admin/application',
      name: 'admin-dashboard',
      component: AdminDashboard,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/companies',
      name: 'company-directory',
      component: CompanyDirectory,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/login',
    },
  ],
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Re-hydrate user session from /auth/me on refresh when a token is stored
  if (authStore.token && !authStore.user) {
    await authStore.hydrate();
  }

  // Block unauthenticated users from protected routes
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return '/login';
  }

  // Block non-admin users from coordinator/admin routes
  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    return '/application';
  }

  // Block admin users from student-only routes (protects student reminders/stages privacy)
  if (to.meta.requiresStudent && authStore.isAdmin) {
    return '/admin/application';
  }

  // Redirect already logged-in users away from /login
  if (to.path === '/login' && authStore.isAuthenticated) {
    return authStore.isAdmin ? '/admin/application' : '/application';
  }

  return true;
});

export default router;
