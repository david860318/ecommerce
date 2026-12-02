import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '../stores/authStore'
import { showToast } from '../composables/useToast'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/category/:category?',
      name: 'Category',
      component: () => import('../views/CategoryView.vue')
    },
    {
      path: '/product/:id',
      name: 'product-detail',
      component: () => import('../views/ProductDetailView.vue')
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('../views/CheckoutView.vue')
    },
    {
      path: '/order-success',
      name: 'order-success',
      component: () => import('../views/OrderSuccessView.vue')
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue')
    },
    {
      path: '/admin',
      component: () => import('../views/admin/AdminLayout.vue'),
      meta: { requiresAdmin: true },
      children: [
        { path: '', name: 'admin-dashboard', component: () => import('../views/admin/DashboardView.vue') },
        { path: 'products', name: 'admin-products', component: () => import('../views/admin/ProductManageView.vue') },
        { path: 'orders', name: 'admin-orders', component: () => import('../views/admin/OrderManageView.vue') },
        { path: 'marketing', name: 'admin-marketing', component: () => import('../views/admin/MarketingCrmView.vue') },
        { path: 'settings', name: 'admin-settings', component: () => import('../views/admin/PromotionSettingsView.vue') },
        { path: 'cms', name: 'admin-cms', component: () => import('../views/admin/CmsLayoutView.vue') },
        { path: 'cs', name: 'admin-cs', component: () => import('../views/admin/CustomerServiceView.vue') },
        { path: 'logs', name: 'admin-logs', component: () => import('../views/admin/AuditLogView.vue') }
      ]
    },
    {
      path: '/policy/:tab?',
      name: 'policy',
      component: () => import('../views/PolicyView.vue')
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ],
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' }
  }
})

// 全域守衛安全防護
router.beforeEach((to, from, next) => {
  if (to.meta && to.meta.requiresAdmin) {
    const authStore = useAuthStore()
    if (!authStore.isAdmin) {
      showToast('您目前的帳號身分非管理員，無法造訪後台系統！', 'error', '權限不足')
      return next({ path: '/' })
    }
  }
  next()
})

export default router