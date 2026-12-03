import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '../stores/authStore'
import { showToast } from '../composables/useToast'
import { updatePageSeo } from '../composables/useSeo'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: {
        title: 'M & D | 品牌選物',
        description:
          'M & D 品牌選物｜嚴選正韓設計服飾、質感配件與日常穿搭單品，提供快速超商取貨、LINE Pay 線上付款與會員專屬 VIP 紅利回饋。'
      }
    },
    {
      path: '/category/:category?',
      name: 'Category',
      component: () => import('../views/CategoryView.vue'),
      meta: {
        title: '精選商品分類 | M & D 品牌選物'
      }
    },
    {
      path: '/product/:id',
      name: 'product-detail',
      component: () => import('../views/ProductDetailView.vue'),
      meta: {
        title: '商品詳情 | M & D 品牌選物'
      }
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('../views/CheckoutView.vue'),
      meta: {
        title: '填寫訂單與結帳 | M & D 品牌選物',
        noindex: true
      }
    },
    {
      path: '/order-success',
      name: 'order-success',
      component: () => import('../views/OrderSuccessView.vue'),
      meta: {
        title: '訂單確認 | M & D 品牌選物',
        noindex: true
      }
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
      meta: {
        title: '會員中心 | M & D 品牌選物',
        noindex: true
      }
    },
    {
      path: '/admin',
      component: () => import('../views/admin/AdminLayout.vue'),
      meta: { requiresAdmin: true, noindex: true, title: '後台管理系統 | M & D 品牌選物' },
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
      component: () => import('../views/PolicyView.vue'),
      meta: {
        title: '顧客服務與政策說明 | M & D 品牌選物',
        description: 'M & D 品牌選物購物須知、運送方式、7 天鑑賞期退換貨流程與隱私權保護政策說明。'
      }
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

// 路由切換後更新基礎 SEO Meta（分類與商品頁會由元件內進一步覆寫為動態內容）
router.afterEach((to) => {
  const matchedWithMeta = [...to.matched].reverse().find((r) => r.meta?.title || r.meta?.noindex)
  updatePageSeo({
    title: matchedWithMeta?.meta?.title || 'M & D | 品牌選物',
    description: matchedWithMeta?.meta?.description,
    noindex: Boolean(matchedWithMeta?.meta?.noindex)
  })
})

export default router