<template>
  <div class="promotion-settings-page mx-auto w-100">
    <div class="sections-stack">
      <!-- 頁首卡片 -->
      <div class="header-card bg-white rounded-4 border shadow-xs d-flex justify-content-between align-items-center flex-wrap gap-3">
        <div>
          <span class="badge bg-light text-secondary border rounded-pill font-monospace px-2 py-1 mb-2 d-inline-block" style="font-size: 10px; letter-spacing: 0.08em;">
            PROMOTION &amp; POINTS POLICY
          </span>
          <h1 class="h4 fw-bold text-dark font-serif mb-1">免運門檻與紅利點數折抵設定</h1>
          <p class="small text-muted mb-0">
            統一設定全站滿額免運門檻，以及結帳時紅利點數可折抵的上限百分比與適用商品類別（新品 / 過季商品）
          </p>
        </div>

        <div class="d-flex align-items-center gap-2 flex-shrink-0">
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm rounded-pill px-3 py-2 font-monospace"
            :disabled="isSaving"
            @click="resetFormFromStore"
          >
            重設變更
          </button>
          <button
            type="button"
            class="btn btn-dark btn-sm rounded-pill px-4 py-2 fw-bold shadow-2xs d-flex align-items-center gap-2"
            :disabled="isSaving"
            @click="handleSave"
          >
            <Save style="width: 14px; height: 14px;" />
            <span>{{ isSaving ? '儲存中...' : '儲存全部設定' }}</span>
          </button>
        </div>
      </div>

      <!-- 兩個核心設定區塊置於同一頁面 -->
      <div class="row g-4">
        <!-- (1) 調整免運金額的功能 -->
        <div class="col-12 col-xl-6">
          <div class="setting-card bg-white rounded-4 border shadow-xs h-100 d-flex flex-column justify-content-between">
            <div class="card-inner-stack">
              <div class="d-flex justify-content-between align-items-start gap-3 pb-3 border-bottom">
                <div class="d-flex align-items-center gap-3">
                  <div class="icon-badge rounded-3 border d-flex align-items-center justify-content-center flex-shrink-0">
                    <Truck style="width: 19px; height: 19px;" class="text-dark" />
                  </div>
                  <div>
                    <h2 class="fs-6 fw-bold text-dark font-serif mb-1">免運門檻金額設定</h2>
                    <p class="text-muted mb-0" style="font-size: 12px;">單筆訂單商品小計達指定金額即自動免除運費</p>
                  </div>
                </div>

                <div class="form-check form-switch m-0 pt-1">
                  <input
                    id="freeShippingSwitch"
                    v-model="form.freeShippingEnabled"
                    class="form-check-input"
                    type="checkbox"
                    role="switch"
                    style="cursor: pointer; width: 44px; height: 23px;"
                  />
                </div>
              </div>

              <div class="sub-block rounded-4 bg-cream-soft border">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <label for="freeShippingThresholdInput" class="form-label text-dark fw-semibold small mb-0">
                    免運門檻金額 (NT$)
                  </label>
                  <span
                    class="badge rounded-pill font-monospace px-2 py-1"
                    :class="form.freeShippingEnabled ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-secondary-subtle text-secondary border'"
                    style="font-size: 10.5px;"
                  >
                    {{ form.freeShippingEnabled ? '滿額免運啟用中' : '目前已停用免運' }}
                  </span>
                </div>

                <div class="input-group">
                  <span class="input-group-text bg-white font-monospace fw-bold text-secondary">NT$</span>
                  <input
                    id="freeShippingThresholdInput"
                    v-model.number="form.freeShippingThreshold"
                    type="number"
                    min="0"
                    step="1"
                    :disabled="!form.freeShippingEnabled"
                    class="form-control font-monospace fw-bold bg-white"
                    placeholder="請輸入免運金額，例如：1500"
                  />
                  <span class="input-group-text bg-white font-monospace small text-muted">以上免運</span>
                </div>
              </div>

              <div class="sub-block rounded-4 border bg-white small">
                <div class="fw-bold text-dark mb-3 font-monospace d-flex align-items-center justify-content-between" style="font-size: 11.5px;">
                  <span>結帳運費套用預覽</span>
                  <span class="text-muted fw-normal">即時試算規則</span>
                </div>
                <div class="preview-list text-secondary font-monospace" style="font-size: 12px;">
                  <div class="d-flex justify-content-between align-items-center preview-row rounded-3 bg-light">
                    <span>7-11 純取貨</span>
                    <span class="text-dark fw-semibold">
                      {{ form.freeShippingEnabled ? `未滿 $${Number(form.freeShippingThreshold || 0).toLocaleString()} 收 $60 / 達標 $0` : '固定收 NT$ 60' }}
                    </span>
                  </div>
                  <div class="d-flex justify-content-between align-items-center preview-row rounded-3 bg-light">
                    <span>黑貓宅急便</span>
                    <span class="text-dark fw-semibold">
                      {{ form.freeShippingEnabled ? `未滿 $${Number(form.freeShippingThreshold || 0).toLocaleString()} 收 $100 / 達標 $0` : '固定收 NT$ 100' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div class="pt-3 mt-4 border-top text-muted font-monospace" style="font-size: 11px;">
              判斷基準：依「已選商品小計」是否大於或等於免運門檻金額自動折免。
            </div>
          </div>
        </div>

        <!-- (2) 調整紅利點數可以折扣的 % 數以及可以折扣的商品類別 (複選) -->
        <div class="col-12 col-xl-6">
          <div class="setting-card bg-white rounded-4 border shadow-xs h-100 d-flex flex-column justify-content-between">
            <div class="card-inner-stack">
              <div class="d-flex justify-content-between align-items-start gap-3 pb-3 border-bottom">
                <div class="d-flex align-items-center gap-3">
                  <div class="icon-badge rounded-3 border d-flex align-items-center justify-content-center flex-shrink-0">
                    <Coins style="width: 19px; height: 19px;" class="text-dark" />
                  </div>
                  <div>
                    <h2 class="fs-6 fw-bold text-dark font-serif mb-1">紅利點數折抵規則設定</h2>
                    <p class="text-muted mb-0" style="font-size: 12px;">設定紅利最高可折抵 % 數，並複選開放折抵之商品類別</p>
                  </div>
                </div>
              </div>

              <!-- 紅利可折抵 % 數（純手動輸入） -->
              <div class="sub-block rounded-4 bg-cream-soft border">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <label for="pointsPercentInput" class="form-label text-dark fw-semibold small mb-0">
                    紅利點數最高可折抵比例 (%)
                  </label>
                  <span class="badge bg-dark text-white rounded-pill font-monospace px-2 py-1" style="font-size: 11px;">
                    上限 {{ clampedPointsPercent }}%
                  </span>
                </div>

                <div class="input-group">
                  <input
                    id="pointsPercentInput"
                    v-model.number="form.pointsMaxDiscountPercent"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    class="form-control font-monospace fw-bold bg-white"
                    placeholder="請輸入 0 ~ 100 的百分比，例如：50"
                  />
                  <span class="input-group-text bg-white font-monospace fw-bold text-primary">%</span>
                </div>
              </div>

              <!-- 可折扣的商品類別 (複選：新品 / 過季商品) -->
              <div class="sub-block rounded-4 bg-cream-soft border">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <div>
                    <div class="text-dark fw-semibold small mb-1">可折扣的商品類別（複選）</div>
                    <div class="text-muted" style="font-size: 11.5px;">
                      已選擇 {{ form.pointsEligibleCategories.length }} / {{ categoryOptions.length }} 個商品類別
                    </div>
                  </div>
                  <div class="d-flex gap-2">
                    <button
                      type="button"
                      class="btn btn-outline-dark btn-sm rounded-pill px-3 py-1 font-monospace bg-white"
                      style="font-size: 11px;"
                      @click="selectAllCategories"
                    >
                      全選
                    </button>
                    <button
                      type="button"
                      class="btn btn-outline-secondary btn-sm rounded-pill px-3 py-1 font-monospace bg-white"
                      style="font-size: 11px;"
                      @click="clearAllCategories"
                    >
                      全不選
                    </button>
                  </div>
                </div>

                <div class="row g-3">
                  <div v-for="opt in categoryOptions" :key="opt.value" class="col-12 col-sm-6">
                    <label
                      class="category-option-card d-flex align-items-start gap-2 rounded-3 border bg-white user-select-none h-100"
                      :class="form.pointsEligibleCategories.includes(opt.value) ? 'is-checked' : 'opacity-75'"
                    >
                      <input
                        v-model="form.pointsEligibleCategories"
                        type="checkbox"
                        :value="opt.value"
                        class="form-check-input mt-1 flex-shrink-0"
                        style="width: 17px; height: 17px; cursor: pointer;"
                      />
                      <div class="min-w-0">
                        <div class="small fw-bold text-dark mb-1">{{ opt.label }}</div>
                        <div class="text-muted" style="font-size: 11px;">{{ opt.desc }}</div>
                      </div>
                    </label>
                  </div>
                </div>

                <div
                  v-if="form.pointsEligibleCategories.length === 0 || clampedPointsPercent === 0"
                  class="alert alert-warning py-2 px-3 mt-3 mb-0 small rounded-3"
                  style="font-size: 11.5px;"
                >
                  注意：目前{{ clampedPointsPercent === 0 ? '折抵比例為 0%' : '未勾選任何商品類別' }}，顧客結帳時將無法使用紅利點數折抵。
                </div>
              </div>
            </div>

            <div class="pt-3 mt-4 border-top text-muted font-monospace" style="font-size: 11px;">
              計算方式：結帳可折抵點數上限 = 符合勾選類別之商品小計 × {{ clampedPointsPercent }}%（且不超過實付餘額）。
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch, onMounted } from 'vue'
import { Truck, Coins, Save } from 'lucide-vue-next'
import { useMarketingStore } from '../../stores/marketingStore'
import { useAdminStore } from '../../stores/adminStore'
import { showToast } from '../../composables/useToast'

const marketingStore = useMarketingStore()
const adminStore = useAdminStore()

const isSaving = ref(false)

const categoryOptions = [
  {
    value: 'NEW',
    label: '✨ 新品',
    desc: '當季新款正價服飾商品'
  },
  {
    value: 'OFF_SEASON',
    label: '🏷️ 過季商品',
    desc: '換季折扣或過季出清商品'
  }
]

const validCategoryValues = categoryOptions.map(o => o.value)

const form = reactive({
  freeShippingEnabled: true,
  freeShippingThreshold: 1500,
  pointsMaxDiscountPercent: 50,
  pointsEligibleCategories: ['NEW', 'OFF_SEASON']
})

const clampedPointsPercent = computed(() => {
  const raw = Number(form.pointsMaxDiscountPercent)
  if (!Number.isFinite(raw)) return 0
  return Math.min(100, Math.max(0, Math.round(raw)))
})

const resetFormFromStore = () => {
  const s = marketingStore.storeSettings || {}
  form.freeShippingEnabled = s.freeShippingEnabled !== false
  form.freeShippingThreshold = Math.max(0, Number(s.freeShippingThreshold ?? 1500))
  form.pointsMaxDiscountPercent = Math.min(100, Math.max(0, Number(s.pointsMaxDiscountPercent ?? 50)))
  form.pointsEligibleCategories = Array.isArray(s.pointsEligibleCategories)
    ? s.pointsEligibleCategories.filter(v => validCategoryValues.includes(v))
    : [...validCategoryValues]
}

watch(
  () => marketingStore.storeSettings,
  () => {
    resetFormFromStore()
  },
  { deep: true, immediate: true }
)

onMounted(async () => {
  if (!marketingStore.isLoaded) {
    await marketingStore.fetchMarketingConfig()
  }
  resetFormFromStore()
})

const selectAllCategories = () => {
  form.pointsEligibleCategories = [...validCategoryValues]
}

const clearAllCategories = () => {
  form.pointsEligibleCategories = []
}

const handleSave = async () => {
  const cleanThreshold = Math.max(0, Math.round(Number(form.freeShippingThreshold) || 0))
  const cleanPercent = clampedPointsPercent.value

  isSaving.value = true
  try {
    const res = await marketingStore.saveStoreSettings({
      freeShippingEnabled: form.freeShippingEnabled,
      freeShippingThreshold: cleanThreshold,
      pointsMaxDiscountPercent: cleanPercent,
      pointsEligibleCategories: [...form.pointsEligibleCategories]
    })

    if (res?.success) {
      showToast('免運門檻與紅利點數折抵設定已更新並同步至前台結帳！', 'success', '設定已儲存')
      if (adminStore.fetchLogs) adminStore.fetchLogs()
    } else {
      showToast(res?.message || '儲存設定失敗，請稍後再試', 'error', '儲存失敗')
    }
  } catch (err) {
    showToast(err?.message || '儲存設定時發生錯誤', 'error', '儲存失敗')
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.promotion-settings-page {
  max-width: 1180px;
  padding: 20px 24px 32px;
}

.sections-stack {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.header-card {
  padding: 24px 28px;
  border-color: #ebe5dc !important;
}

.setting-card {
  padding: 28px;
  border-color: #ebe5dc !important;
}

.card-inner-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sub-block {
  padding: 20px;
}

.preview-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-row {
  padding: 10px 14px;
}

.icon-badge {
  width: 42px;
  height: 42px;
  background-color: #faf8f5;
  border-color: #e8e1d7 !important;
}

.bg-cream-soft {
  background-color: #faf8f5;
  border-color: #ebe5dc !important;
}

.category-option-card {
  padding: 14px 16px;
  cursor: pointer;
  border-color: #e5dfd6 !important;
  transition: all 0.18s ease;
}

.category-option-card:hover {
  border-color: #b9afa2 !important;
}

.category-option-card.is-checked {
  border-color: #2d2621 !important;
  background-color: #fffdfa !important;
  box-shadow: 0 2px 8px rgba(45, 38, 33, 0.06);
}
</style>