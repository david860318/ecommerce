<template>
  <div class="d-flex flex-column gap-4 w-100" style="min-width: 0;">
    <!-- 頁首標題 -->
    <div class="px-1 d-flex justify-content-between align-items-end flex-wrap gap-3">
      <div>
        <h1 class="h4 fw-bold text-dark font-serif mb-1">免運門檻與紅利點數折抵設定</h1>
        <p class="small text-muted mb-0">
          於同一頁面統一管理全站免運金額門檻，以及結帳時紅利點數可折扣的百分比上限與適用商品類別
        </p>
      </div>
      <div class="d-flex align-items-center gap-2">
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm rounded-pill px-3.5 py-2 font-monospace"
          :disabled="isSaving"
          @click="resetFormFromStore"
        >
          重設變更
        </button>
        <button
          type="button"
          class="btn btn-dark btn-sm rounded-pill px-4 py-2 fw-bold shadow-2xs d-flex align-items-center gap-1.5"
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
        <div class="card-korean bg-white p-4 rounded-4 border shadow-xs h-100 d-flex flex-column justify-content-between gap-4">
          <div class="d-flex flex-column gap-3.5">
            <div class="d-flex justify-content-between align-items-start gap-3 pb-3 border-bottom">
              <div class="d-flex align-items-center gap-2.5">
                <div class="rounded-3 bg-light border d-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px;">
                  <Truck style="width: 18px; height: 18px;" class="text-dark" />
                </div>
                <div>
                  <h2 class="fs-6 fw-bold text-dark font-serif mb-0.5">免運門檻金額設定</h2>
                  <p class="text-muted mb-0" style="font-size: 12px;">設定單筆訂單達指定商品小計後自動免除運費</p>
                </div>
              </div>

              <div class="form-check form-switch m-0 pt-1">
                <input
                  id="freeShippingSwitch"
                  v-model="form.freeShippingEnabled"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                  style="cursor: pointer; width: 42px; height: 22px;"
                />
              </div>
            </div>

            <div class="p-3.5 rounded-3 bg-light border">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <label for="freeShippingThresholdInput" class="form-label text-dark fw-semibold small mb-0">
                  免運門檻金額 (NT$)
                </label>
                <span
                  class="badge rounded-pill font-monospace px-2.5 py-1"
                  :class="form.freeShippingEnabled ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'"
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
                  step="100"
                  :disabled="!form.freeShippingEnabled"
                  class="form-control font-monospace fw-bold bg-white"
                  placeholder="例如：1500"
                />
                <span class="input-group-text bg-white font-monospace small text-muted">以上免運</span>
              </div>

              <div class="d-flex flex-wrap gap-1.5 mt-2.5">
                <button
                  v-for="preset in shippingPresets"
                  :key="preset"
                  type="button"
                  class="btn btn-sm rounded-pill px-2.5 py-1 font-monospace"
                  :class="form.freeShippingThreshold === preset && form.freeShippingEnabled ? 'btn-dark' : 'btn-outline-secondary bg-white'"
                  style="font-size: 11px;"
                  @click="applyShippingPreset(preset)"
                >
                  {{ preset === 0 ? '全館免運 ($0)' : `滿 $${preset.toLocaleString()}` }}
                </button>
              </div>
            </div>

            <div class="p-3.5 rounded-3 border bg-white small">
              <div class="fw-bold text-dark mb-2 font-monospace" style="font-size: 11.5px;">結帳運費套用預覽</div>
              <div class="d-flex flex-column gap-1.5 text-secondary font-monospace" style="font-size: 12px;">
                <div class="d-flex justify-content-between">
                  <span>• 7-11 純取貨運費</span>
                  <span class="text-dark fw-semibold">
                    {{ form.freeShippingEnabled ? `未滿 $${Number(form.freeShippingThreshold || 0).toLocaleString()} 收 $60 / 達標 $0` : '固定收 NT$ 60' }}
                  </span>
                </div>
                <div class="d-flex justify-content-between">
                  <span>• 黑貓宅急便運費</span>
                  <span class="text-dark fw-semibold">
                    {{ form.freeShippingEnabled ? `未滿 $${Number(form.freeShippingThreshold || 0).toLocaleString()} 收 $100 / 達標 $0` : '固定收 NT$ 100' }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-3 border-top text-muted font-monospace" style="font-size: 11px;">
            判斷基準：依「已選商品小計」是否大於或等於免運門檻金額自動折免。
          </div>
        </div>
      </div>

      <!-- (2) 調整紅利點數可以折扣的 % 數以及可以折扣的商品類別 (複選) -->
      <div class="col-12 col-xl-6">
        <div class="card-korean bg-white p-4 rounded-4 border shadow-xs h-100 d-flex flex-column justify-content-between gap-4">
          <div class="d-flex flex-column gap-3.5">
            <div class="d-flex justify-content-between align-items-start gap-3 pb-3 border-bottom">
              <div class="d-flex align-items-center gap-2.5">
                <div class="rounded-3 bg-light border d-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px;">
                  <Coins style="width: 18px; height: 18px;" class="text-dark" />
                </div>
                <div>
                  <h2 class="fs-6 fw-bold text-dark font-serif mb-0.5">紅利點數折抵規則設定</h2>
                  <p class="text-muted mb-0" style="font-size: 12px;">控制紅利點數最高可折抵的 % 數，並複選開放折抵的商品類別</p>
                </div>
              </div>
            </div>

            <!-- 紅利可折抵 % 數 -->
            <div class="p-3.5 rounded-3 bg-light border">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <label for="pointsPercentInput" class="form-label text-dark fw-semibold small mb-0">
                  紅利點數最高可折抵比例 (%)
                </label>
                <span class="badge bg-dark text-white rounded-pill font-monospace px-2.5 py-1" style="font-size: 11px;">
                  上限 {{ clampedPointsPercent }}%
                </span>
              </div>

              <div class="input-group mb-2.5">
                <input
                  id="pointsPercentInput"
                  v-model.number="form.pointsMaxDiscountPercent"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  class="form-control font-monospace fw-bold bg-white"
                  placeholder="例如：50"
                />
                <span class="input-group-text bg-white font-monospace fw-bold text-primary">%</span>
              </div>

              <input
                v-model.number="form.pointsMaxDiscountPercent"
                type="range"
                min="0"
                max="100"
                step="5"
                class="form-range mb-2"
              />

              <div class="d-flex flex-wrap gap-1.5">
                <button
                  v-for="pct in percentPresets"
                  :key="pct"
                  type="button"
                  class="btn btn-sm rounded-pill px-2.5 py-1 font-monospace"
                  :class="clampedPointsPercent === pct ? 'btn-dark' : 'btn-outline-secondary bg-white'"
                  style="font-size: 11px;"
                  @click="form.pointsMaxDiscountPercent = pct"
                >
                  {{ pct }}%
                </button>
              </div>
            </div>

            <!-- 可折扣的商品類別 (複選) -->
            <div class="p-3.5 rounded-3 bg-light border">
              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2.5">
                <div>
                  <div class="text-dark fw-semibold small">可折扣的商品類別（複選）</div>
                  <div class="text-muted" style="font-size: 11.5px;">
                    已選擇 {{ form.pointsEligibleCategories.length }} / {{ allCategoryOptions.length }} 個類別
                  </div>
                </div>
                <div class="d-flex gap-1.5">
                  <button
                    type="button"
                    class="btn btn-outline-dark btn-sm rounded-pill px-2.5 py-1 font-monospace bg-white"
                    style="font-size: 11px;"
                    @click="selectAllCategories"
                  >
                    全選
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm rounded-pill px-2.5 py-1 font-monospace bg-white"
                    style="font-size: 11px;"
                    @click="clearAllCategories"
                  >
                    全不選
                  </button>
                </div>
              </div>

              <div v-if="allCategoryOptions.length > 0" class="row g-2">
                <div v-for="cat in allCategoryOptions" :key="cat" class="col-12 col-sm-6">
                  <label
                    class="d-flex align-items-center gap-2.5 p-2.5 px-3 rounded-3 border bg-white user-select-none transition"
                    :class="form.pointsEligibleCategories.includes(cat) ? 'border-dark shadow-2xs' : 'opacity-75'"
                    style="cursor: pointer;"
                  >
                    <input
                      v-model="form.pointsEligibleCategories"
                      type="checkbox"
                      :value="cat"
                      class="form-check-input m-0 flex-shrink-0"
                      style="width: 17px; height: 17px; cursor: pointer;"
                    />
                    <span class="small fw-semibold text-dark text-truncate">{{ cat }}</span>
                  </label>
                </div>
              </div>
              <div v-else class="text-muted small py-2">
                目前尚無商品類別資料。
              </div>

              <div
                v-if="form.pointsEligibleCategories.length === 0 || clampedPointsPercent === 0"
                class="alert alert-warning py-2 px-3 mt-2.5 mb-0 small"
                style="font-size: 11.5px;"
              >
                注意：目前{{ clampedPointsPercent === 0 ? '折抵比例為 0%' : '未勾選任何商品類別' }}，顧客結帳時將無法使用紅利點數折抵。
              </div>
            </div>
          </div>

          <div class="pt-3 border-top text-muted font-monospace" style="font-size: 11px;">
            計算方式：結帳可折抵點數上限 = 符合類別之商品小計 × {{ clampedPointsPercent }}%（且不超過實付餘額）。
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
import { useProductStore } from '../../stores/productStore'
import { useAdminStore } from '../../stores/adminStore'
import { showToast } from '../../composables/useToast'

const marketingStore = useMarketingStore()
const productStore = useProductStore()
const adminStore = useAdminStore()

const isSaving = ref(false)
const shippingPresets = [0, 1000, 1500, 2000, 3000]
const percentPresets = [10, 20, 30, 50, 100]

const allCategoryOptions = computed(() => {
  const set = new Set()
  ;(marketingStore.categoryTree || []).forEach(c => {
    if (c?.name) set.add(c.name)
  })
  ;(productStore.categories || []).forEach(c => {
    if (c && c !== 'ALL') set.add(c)
  })
  ;(productStore.products || []).forEach(p => {
    if (p?.category) set.add(p.category)
  })
  return Array.from(set)
})

const form = reactive({
  freeShippingEnabled: true,
  freeShippingThreshold: 1500,
  pointsMaxDiscountPercent: 50,
  pointsEligibleCategories: []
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
    ? [...s.pointsEligibleCategories]
    : [...allCategoryOptions.value]
}

watch(
  () => [marketingStore.storeSettings, allCategoryOptions.value],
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

const applyShippingPreset = (amount) => {
  form.freeShippingEnabled = true
  form.freeShippingThreshold = amount
}

const selectAllCategories = () => {
  form.pointsEligibleCategories = [...allCategoryOptions.value]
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