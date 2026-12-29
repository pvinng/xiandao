<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Clock, MapPin, CircleAlert } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import { useCart } from '../composables/useCart'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { repository } from '../data'
import { validateBuyerField } from '../data/models'
import { makeIdemKey } from '../utils/id'
import { formatDateTime } from '../utils/format'

const router = useRouter()
const { items, count, totalAmount, clear, syncFromProducts } = useCart()
const { buyer, saveBuyer } = useUser()
const { show } = useToast()

const FIELDS = ['buyerName', 'buyerPhone', 'dorm', 'remark']

const form = reactive({
  buyerName: '',
  buyerPhone: '',
  dorm: '',
  remark: ''
})

const errors = reactive({
  buyerName: '',
  buyerPhone: '',
  dorm: '',
  remark: ''
})

const batch = ref(null)
const submitting = ref(false)
const submitError = ref('')

// 一次结算会话一个幂等键：重复点击或重复提交只会生成一张订单
const idemKey = makeIdemKey()

const hasError = computed(() => FIELDS.some((f) => errors[f]))

function check(field) {
  errors[field] = validateBuyerField(field, form[field]) || ''
  return !errors[field]
}

function onInput(field) {
  if (errors[field]) check(field)
  submitError.value = ''
}

function validateAll() {
  let ok = true
  for (const field of FIELDS) {
    if (!check(field)) ok = false
  }
  return ok
}

async function load() {
  try {
    batch.value = await repository.getBatch()
  } catch {
    batch.value = null
  }
  try {
    const list = await repository.listProducts({ includeOffShelf: true })
    syncFromProducts(Object.fromEntries(list.map((p) => [p.id, p])))
  } catch {
    // 价格同步失败时保留购物车原价，提交订单时仍会以云端最新价格为准
  }
}

async function submit() {
  if (submitting.value) return
  submitError.value = ''
  if (!validateAll()) return
  if (!items.length) {
    submitError.value = '购物车是空的'
    return
  }

  submitting.value = true
  try {
    const order = await repository.createOrder({
      buyerName: form.buyerName,
      buyerPhone: form.buyerPhone,
      dorm: form.dorm,
      remark: form.remark,
      items: items.map((it) => ({ productId: it.productId, qty: it.qty })),
      idemKey
    })

    saveBuyer({
      name: form.buyerName.trim(),
      phone: form.buyerPhone.trim(),
      dorm: form.dorm.trim()
    })
    clear()
    router.replace(`/order-success/${order.orderNo}`)
  } catch (err) {
    submitError.value = err.message || '下单失败，请重试'
    show(submitError.value, 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  // 预填上次填写的信息
  form.buyerName = buyer.value.name || ''
  form.buyerPhone = buyer.value.phone || ''
  form.dorm = buyer.value.dorm || ''
  load()
})
</script>

<template>
  <div class="page-rise">
    <AppHeader title="确认订单" :subtitle="count ? `共 ${count} 件 · 填写取货信息` : ''" />

    <div v-if="!items.length" class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[620px] lg:mx-auto lg:pb-12">
      <div class="paper-card">
        <EmptyState text="购物车是空的" hint="先去挑点水果再结算">
          <button type="button" class="btn-primary h-10 !min-h-[40px] !px-6 text-[13px]" @click="router.push('/')">去逛逛</button>
        </EmptyState>
      </div>
    </div>

    <div
      v-else
      class="px-3 pt-4 pb-4 space-y-3 lg:px-0 lg:pt-6 lg:pb-12 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:items-start lg:space-y-0"
    >
      <div class="space-y-3 lg:space-y-4">
        <!-- 当前拼团 -->
        <div
          v-if="batch"
          class="relative overflow-hidden rounded-[24px] hero-surface p-4 lg:p-5 text-white shadow-[0_20px_46px_-30px_rgba(20,59,42,0.65)]"
        >
          <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
          <div class="relative z-10 space-y-2 text-[11.5px] leading-5 text-[#C9DDD0]">
            <p v-if="batch.code" class="flex flex-wrap items-center gap-2 text-white">
              <span class="text-[10px] tracking-[0.14em] text-[#AFC9B9]">当前拼团</span>
              <span class="rounded-full border border-white/14 bg-white/[0.1] px-2.5 py-0.5 font-mono text-[12px] font-semibold tracking-[0.12em] text-white">
                {{ batch.code }}
              </span>
              <span class="min-w-0 truncate text-[11.5px] text-[#C9DDD0]">{{ batch.title }}</span>
            </p>
            <p class="flex items-center gap-2">
              <Clock :size="13" class="text-[#9FBDAA] shrink-0" />
              <span>截单 {{ formatDateTime(batch.cutoffAt) }}</span>
            </p>
            <p class="flex items-center gap-2">
              <MapPin :size="13" class="text-[#9FBDAA] shrink-0" />
              <span>{{ formatDateTime(batch.pickupAt) }} 自提 · {{ batch.pickupPlace }}</span>
            </p>
          </div>
        </div>

        <!-- 取货信息 -->
        <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-6 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
          <p class="eyebrow !text-[9.5px]">PICKUP DETAILS</p>
          <h2 class="mt-2 font-display text-[20px] text-[#143B2A]">取货信息</h2>
          <div class="mt-4 space-y-4 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-4 lg:space-y-0">
            <div>
              <label class="field-label" for="buyerName">姓名</label>
              <input
                id="buyerName"
                v-model="form.buyerName"
                type="text"
                maxlength="20"
                placeholder="取货时核对用"
                class="field-input"
                :class="{ 'is-error': errors.buyerName }"
                @blur="check('buyerName')"
                @input="onInput('buyerName')"
              />
              <p v-if="errors.buyerName" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.buyerName }}</p>
            </div>

            <div>
              <label class="field-label" for="buyerPhone">手机号</label>
              <input
                id="buyerPhone"
                v-model="form.buyerPhone"
                type="tel"
                inputmode="numeric"
                maxlength="11"
                placeholder="11 位手机号"
                class="field-input"
                :class="{ 'is-error': errors.buyerPhone }"
                @blur="check('buyerPhone')"
                @input="onInput('buyerPhone')"
              />
              <p v-if="errors.buyerPhone" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.buyerPhone }}</p>
            </div>

            <div class="lg:col-span-2">
              <label class="field-label" for="dorm">宿舍楼栋</label>
              <input
                id="dorm"
                v-model="form.dorm"
                type="text"
                maxlength="30"
                placeholder="例如：东区 3 栋 402"
                class="field-input"
                :class="{ 'is-error': errors.dorm }"
                @blur="check('dorm')"
                @input="onInput('dorm')"
              />
              <p v-if="errors.dorm" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.dorm }}</p>
            </div>

            <div class="lg:col-span-2">
              <label class="field-label" for="remark">备注 <span class="font-normal text-[#A6B0A8]">（选填）</span></label>
              <textarea
                id="remark"
                v-model="form.remark"
                rows="2"
                maxlength="100"
                placeholder="例如：晚点来拿 / 不要太熟的"
                class="field-input resize-none"
                :class="{ 'is-error': errors.remark }"
                @blur="check('remark')"
                @input="onInput('remark')"
              />
              <p v-if="errors.remark" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.remark }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-3 lg:space-y-4 lg:sticky lg:top-[190px]">
        <!-- 商品明细 -->
        <div class="rounded-[26px] bg-[#FFFDF8] border border-[#143B2A]/10 p-5 lg:p-6 shadow-[0_18px_46px_-30px_rgba(20,59,42,0.36)]">
          <p class="eyebrow !text-[9.5px]">ORDER SUMMARY</p>
          <p class="mt-2 font-display text-[20px] text-[#143B2A]">商品明细</p>
          <div class="mt-4 divide-y divide-[#143B2A]/8">
            <div
              v-for="it in items"
              :key="it.productId"
              class="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 text-[12.5px]"
            >
              <div class="min-w-0">
                <p class="truncate font-medium text-[#143B2A]">{{ it.name }}</p>
                <p class="mt-0.5 text-[11px] text-[#8B978E]">{{ it.unit }} · × {{ it.qty }}</p>
              </div>
              <PriceTag :value="it.price * it.qty" />
            </div>
          </div>
          <div class="receipt-rule my-4"></div>
          <div class="flex items-center justify-between">
            <span class="text-[12px] text-[#7B877F]">合计</span>
            <PriceTag :value="totalAmount" size="lg" />
          </div>
        </div>

        <div
          v-if="submitError"
          class="px-4 py-3 rounded-2xl bg-[#FFF7F5] border border-[#F0C7BF] flex items-start gap-2.5"
          role="alert"
        >
          <CircleAlert :size="15" class="text-[#B44A3A] shrink-0 mt-0.5" />
          <p class="text-[12px] leading-5 text-[#9E4133]">{{ submitError }}</p>
        </div>

        <button
          type="button"
          class="w-full h-12 rounded-full bg-[#173D2B] text-white text-[14px] font-semibold hover:bg-[#1F8A5B] disabled:bg-[#E3E7E2] disabled:text-[#98A39B] shadow-[0_16px_30px_-18px_rgba(20,59,42,0.8)] disabled:shadow-none"
          :disabled="submitting || hasError"
          @click="submit"
        >
          {{ submitting ? '提交中…' : '提交订单' }}
        </button>
        <p class="text-center text-[11px] leading-5 text-[#8B978E]">
          提交后请等待团长确认，取货时出示订单号。
        </p>
      </div>
    </div>
  </div>
</template>
