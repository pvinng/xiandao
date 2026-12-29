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
const { items, count, totalAmount, clear } = useCart()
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
  <AppHeader title="确认订单" :subtitle="count ? `共 ${count} 件` : ''" />

  <div v-if="!items.length" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState text="购物车是空的" hint="先去挑点水果再结算">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
        @click="router.push('/')"
      >
        去逛逛
      </button>
    </EmptyState>
  </div>

  <div
    v-else
    class="p-3 space-y-2.5 lg:p-0 lg:pt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:items-start"
  >
    <div class="space-y-2.5 lg:space-y-4">
      <div
        v-if="batch"
        class="rounded-[20px] bg-white p-3.5 lg:p-4 text-[12px] lg:text-[13px] text-gray-600 space-y-1"
      >
        <p v-if="batch.code" class="flex items-center gap-1.5 text-[#173D2B]">
          <span class="text-gray-400">当前拼团</span>
          <span class="font-mono font-semibold tracking-[0.12em] text-[#1F8A5B]">{{ batch.code }}</span>
          <span class="truncate text-gray-500">{{ batch.title }}</span>
        </p>
        <p class="flex items-center gap-1.5">
          <Clock :size="13" class="text-gray-400 shrink-0" />
          <span>截单 {{ formatDateTime(batch.cutoffAt) }}</span>
        </p>
        <p class="flex items-center gap-1.5">
          <MapPin :size="13" class="text-gray-400 shrink-0" />
          <span>{{ formatDateTime(batch.pickupAt) }} 自提 · {{ batch.pickupPlace }}</span>
        </p>
      </div>

      <div class="rounded-[20px] bg-white p-3.5 lg:p-5 space-y-3">
        <div>
          <label class="block text-[12px] text-gray-500" for="buyerName">姓名</label>
          <input
            id="buyerName"
            v-model="form.buyerName"
            type="text"
            maxlength="20"
            placeholder="取货时核对用"
            class="mt-1 w-full px-3 py-2 rounded-lg border text-[14px] outline-none focus:border-green-500"
            :class="errors.buyerName ? 'border-red-400' : 'border-gray-200'"
            @blur="check('buyerName')"
            @input="onInput('buyerName')"
          />
          <p v-if="errors.buyerName" class="mt-1 text-[11px] text-red-600">{{ errors.buyerName }}</p>
        </div>

        <div>
          <label class="block text-[12px] text-gray-500" for="buyerPhone">手机号</label>
          <input
            id="buyerPhone"
            v-model="form.buyerPhone"
            type="tel"
            inputmode="numeric"
            maxlength="11"
            placeholder="11 位手机号"
            class="mt-1 w-full px-3 py-2 rounded-lg border text-[14px] outline-none focus:border-green-500"
            :class="errors.buyerPhone ? 'border-red-400' : 'border-gray-200'"
            @blur="check('buyerPhone')"
            @input="onInput('buyerPhone')"
          />
          <p v-if="errors.buyerPhone" class="mt-1 text-[11px] text-red-600">{{ errors.buyerPhone }}</p>
        </div>

        <div>
          <label class="block text-[12px] text-gray-500" for="dorm">宿舍楼栋</label>
          <input
            id="dorm"
            v-model="form.dorm"
            type="text"
            maxlength="30"
            placeholder="例如：东区 3 栋 402"
            class="mt-1 w-full px-3 py-2 rounded-lg border text-[14px] outline-none focus:border-green-500"
            :class="errors.dorm ? 'border-red-400' : 'border-gray-200'"
            @blur="check('dorm')"
            @input="onInput('dorm')"
          />
          <p v-if="errors.dorm" class="mt-1 text-[11px] text-red-600">{{ errors.dorm }}</p>
        </div>

        <div>
          <label class="block text-[12px] text-gray-500" for="remark">备注（选填）</label>
          <textarea
            id="remark"
            v-model="form.remark"
            rows="2"
            maxlength="100"
            placeholder="例如：晚点来拿 / 不要太熟的"
            class="mt-1 w-full px-3 py-2 rounded-lg border text-[14px] outline-none focus:border-green-500 resize-none"
            :class="errors.remark ? 'border-red-400' : 'border-gray-200'"
            @blur="check('remark')"
            @input="onInput('remark')"
          />
          <p v-if="errors.remark" class="mt-1 text-[11px] text-red-600">{{ errors.remark }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-2.5 lg:space-y-4 lg:sticky lg:top-36">
      <div class="rounded-[20px] bg-white p-3.5 lg:p-5">
        <p class="text-[13px] lg:text-[15px] font-medium text-gray-900">商品明细</p>
        <div class="mt-2 lg:mt-3 space-y-2">
          <div
            v-for="it in items"
            :key="it.productId"
            class="flex items-center justify-between gap-2 text-[13px]"
          >
            <span class="min-w-0 truncate text-gray-700">{{ it.name }} · {{ it.unit }}</span>
            <span class="shrink-0 text-gray-500">× {{ it.qty }}</span>
            <span class="shrink-0 tabular-nums text-gray-900">
              <PriceTag :value="it.price * it.qty" />
            </span>
          </div>
        </div>
        <div class="mt-3 lg:mt-4 pt-3 lg:pt-4 border-t border-gray-100 flex items-center justify-between">
          <span class="text-[13px] text-gray-500">合计</span>
          <PriceTag :value="totalAmount" size="lg" />
        </div>
      </div>

      <div
        v-if="submitError"
        class="px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2"
        role="alert"
      >
        <CircleAlert :size="16" class="text-red-600 shrink-0 mt-0.5" />
        <p class="text-[12px] leading-5 text-red-700">{{ submitError }}</p>
      </div>

      <button
        type="button"
        class="w-full py-2.5 lg:py-3 rounded-[14px] bg-green-600 text-white text-[14px] lg:text-[15px] font-medium disabled:bg-gray-300 hover:bg-[#17744C] transition-colors"
        :disabled="submitting || hasError"
        @click="submit"
      >
        {{ submitting ? '提交中…' : '提交订单' }}
      </button>
      <p class="hidden lg:block text-center text-[11px] leading-4 text-gray-400">
        提交后请等待团长确认，取货时出示订单号。
      </p>
    </div>
  </div>
</template>
