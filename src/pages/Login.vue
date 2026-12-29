<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, User, CircleAlert, Check } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { validateBuyerField } from '../data/models'

const route = useRoute()
const router = useRouter()
const { isStudent, isLeader, student, loginStudent, logoutStudent, loginLeader, logoutLeader } =
  useUser()
const { show } = useToast()

const tab = ref(route.meta.authTab === 'leader' ? 'leader' : 'student')
const studentError = ref('')
const leaderError = ref('')
const passcode = ref('')

const form = reactive({ name: '', phone: '' })
const errors = reactive({ name: '', phone: '' })

const hasRedirect = computed(
  () => typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
)

function safeRedirect(fallback = '/') {
  const target = route.query.redirect
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
    return target
  }
  return fallback
}

function switchTab(next) {
  tab.value = next
  studentError.value = ''
  leaderError.value = ''
}

function check(field) {
  const ruleField = field === 'name' ? 'buyerName' : 'buyerPhone'
  errors[field] = validateBuyerField(ruleField, form[field]) || ''
  return !errors[field]
}

function onStudentInput(field) {
  if (errors[field]) check(field)
  studentError.value = ''
}

function submitStudent() {
  studentError.value = ''
  const okName = check('name')
  const okPhone = check('phone')
  if (!okName || !okPhone) {
    studentError.value = '请把姓名和手机号填写正确'
    return
  }
  loginStudent({ name: form.name, phone: form.phone })
  show('登录成功', 'success', 1200)
  router.replace(safeRedirect('/'))
}

function submitLeader() {
  leaderError.value = ''
  if (!passcode.value.trim()) {
    leaderError.value = '请输入团长口令'
    return
  }
  if (!loginLeader(passcode.value)) {
    leaderError.value = '口令不正确，请核对后重试'
    return
  }
  passcode.value = ''
  show('已进入团长模式', 'success', 1200)
  const target = safeRedirect('/leader/orders')
  router.replace(target.startsWith('/leader/') ? target : '/leader/orders')
}

function leaveStudent() {
  logoutStudent()
  form.name = ''
  form.phone = ''
  show('已退出学生登录', 'info', 1200)
}

function leaveLeader() {
  logoutLeader()
  show('已退出团长身份', 'info', 1200)
}

watch(
  () => route.meta.authTab,
  (value) => {
    if (value === 'leader') tab.value = 'leader'
  }
)

watch(
  () => student.value,
  (value) => {
    if (!form.name && !form.phone && value?.name) {
      form.name = value.name
      form.phone = value.phone || ''
    }
  },
  { immediate: true }
)
</script>

<template>
  <AppHeader title="登录" subtitle="学生登录后下单、查订单；团长登录后进入工作台" />

  <div class="px-4 pt-5 pb-10 lg:px-0 lg:pt-8 lg:max-w-[980px] lg:mx-auto">
    <div class="lg:grid lg:grid-cols-[1fr_420px] lg:gap-8 lg:items-center">
      <!-- 电脑端左侧说明 -->
      <div class="hidden lg:flex flex-col justify-between rounded-[28px] bg-[#E9F2EC] border border-[#DCE8E1] p-9 min-h-[430px]">
        <div>
          <div class="inline-flex items-center gap-2">
            <span class="w-9 h-9 rounded-[12px] bg-[#1F8A5B] flex items-center justify-center">
              <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" aria-hidden="true">
                <path
                  d="M12 4c4.5 2.2 7 5.8 7 10.2 0 4-2.8 7-7 8.3-4.2-1.3-7-4.3-7-8.3C5 9.8 7.5 6.2 12 4Z"
                  fill="#F6F3EC"
                />
                <path d="M12 5v15" stroke="#1F8A5B" stroke-width="1.8" stroke-linecap="round" />
              </svg>
            </span>
            <span class="text-[20px] font-bold text-[#173D2B]">鲜到</span>
          </div>
          <h2 class="mt-6 text-[34px] leading-[1.25] font-bold text-[#173D2B]">
            一个账号，<br />把拼团和订单都理清楚
          </h2>
          <p class="mt-3 max-w-[360px] text-[14px] leading-7 text-[#53635A]">
            学生用姓名和手机号登录，下单后可在「我的订单」查看进度；团长用口令进入工作台，处理订单和库存。
          </p>
        </div>
        <ul class="mt-8 space-y-2.5 text-[13px] text-[#3F5548]">
          <li class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-white flex items-center justify-center text-[#1F8A5B]">
              <Check :size="12" />
            </span>
            实拍水果图与清晰规格
          </li>
          <li class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-white flex items-center justify-center text-[#1F8A5B]">
              <Check :size="12" />
            </span>
            拼团口令邀请同学一起下单
          </li>
          <li class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-white flex items-center justify-center text-[#1F8A5B]">
              <Check :size="12" />
            </span>
            订单状态实时查看，取货更省心
          </li>
        </ul>
      </div>

      <!-- 登录卡片 -->
      <div class="w-full max-w-[440px] mx-auto lg:mx-0 rounded-[24px] bg-white p-5 lg:p-6 shadow-[0_10px_36px_rgba(23,61,43,0.08)]">
        <div class="grid grid-cols-2 gap-1 rounded-[14px] bg-[#F6F3EC] p-1">
          <button
            type="button"
            class="h-10 rounded-[12px] text-[14px] inline-flex items-center justify-center gap-1.5 transition-colors"
            :class="tab === 'student' ? 'bg-[#1F8A5B] text-white font-medium shadow-sm' : 'text-[#5B665F]'"
            @click="switchTab('student')"
          >
            <User :size="15" />
            <span>学生登录</span>
          </button>
          <button
            type="button"
            class="h-10 rounded-[12px] text-[14px] inline-flex items-center justify-center gap-1.5 transition-colors"
            :class="tab === 'leader' ? 'bg-[#1F8A5B] text-white font-medium shadow-sm' : 'text-[#5B665F]'"
            @click="switchTab('leader')"
          >
            <Lock :size="14" />
            <span>团长登录</span>
          </button>
        </div>

        <div
          v-if="hasRedirect"
          class="mt-4 rounded-xl bg-[#FDF2E7] border border-[#F3D9C4] px-3 py-2 text-[12px] leading-5 text-[#6B4A30]"
        >
          登录后会自动回到刚才的页面。
        </div>

        <!-- 学生登录 -->
        <template v-if="tab === 'student'">
          <template v-if="isStudent">
            <div class="mt-5 text-center">
              <div class="w-12 h-12 mx-auto rounded-full bg-[#E6F0EA] flex items-center justify-center text-[#1F8A5B]">
                <User :size="22" />
              </div>
              <p class="mt-3 text-[16px] font-semibold text-[#173D2B]">已登录：{{ student.name }}</p>
              <p class="mt-1 text-[12px] text-[#7A837C]">{{ student.phone }}</p>
            </div>
            <div class="mt-5 space-y-2.5">
              <RouterLink
                to="/orders"
                class="block w-full py-2.5 rounded-[14px] bg-[#1F8A5B] text-white text-[14px] font-medium text-center hover:bg-[#17744C] transition-colors"
              >
                查看我的订单
              </RouterLink>
              <button
                type="button"
                class="w-full py-2.5 rounded-[14px] border border-[#E7E1D5] bg-white text-[13px] text-[#5B665F] hover:border-[#1F8A5B] transition-colors"
                @click="router.push('/')"
              >
                继续逛逛
              </button>
              <button
                type="button"
                class="w-full py-2 rounded-[14px] text-[12px] text-[#9AA39C] hover:text-red-500 transition-colors"
                @click="leaveStudent"
              >
                退出学生登录
              </button>
            </div>
          </template>

          <template v-else>
            <form class="mt-5 space-y-3.5" @submit.prevent="submitStudent">
              <div>
                <label class="block text-[12px] text-[#7A837C]" for="loginName">姓名</label>
                <input
                  id="loginName"
                  v-model="form.name"
                  type="text"
                  maxlength="20"
                  placeholder="例如：罗同学"
                  class="mt-1 w-full px-3 py-2.5 rounded-[12px] border text-[14px] outline-none focus:border-[#1F8A5B]"
                  :class="errors.name ? 'border-red-400' : 'border-[#E7E1D5]'"
                  @blur="check('name')"
                  @input="onStudentInput('name')"
                />
                <p v-if="errors.name" class="mt-1 text-[11px] text-red-600">{{ errors.name }}</p>
              </div>

              <div>
                <label class="block text-[12px] text-[#7A837C]" for="loginPhone">手机号</label>
                <input
                  id="loginPhone"
                  v-model="form.phone"
                  type="tel"
                  inputmode="numeric"
                  maxlength="11"
                  placeholder="11 位手机号，用于查订单"
                  class="mt-1 w-full px-3 py-2.5 rounded-[12px] border text-[14px] outline-none focus:border-[#1F8A5B]"
                  :class="errors.phone ? 'border-red-400' : 'border-[#E7E1D5]'"
                  @blur="check('phone')"
                  @input="onStudentInput('phone')"
                />
                <p v-if="errors.phone" class="mt-1 text-[11px] text-red-600">{{ errors.phone }}</p>
              </div>

              <p
                v-if="studentError"
                class="flex items-center gap-1 text-[12px] text-red-600"
                role="alert"
              >
                <CircleAlert :size="13" />
                <span>{{ studentError }}</span>
              </p>

              <button
                type="submit"
                class="w-full py-2.5 rounded-[14px] bg-[#1F8A5B] text-white text-[14px] font-medium hover:bg-[#17744C] transition-colors"
              >
                登录并继续
              </button>
              <p class="text-[11px] leading-5 text-center text-[#9AA39C]">
                演示版登录：用姓名和手机号识别本人订单，不会验证短信验证码。
              </p>
            </form>
          </template>
        </template>

        <!-- 团长登录 -->
        <template v-else>
          <template v-if="isLeader">
            <div class="mt-5 text-center">
              <div class="w-12 h-12 mx-auto rounded-full bg-[#E6F0EA] flex items-center justify-center text-[#1F8A5B]">
                <Lock :size="20" />
              </div>
              <p class="mt-3 text-[16px] font-semibold text-[#173D2B]">已验证团长身份</p>
              <p class="mt-1 text-[12px] text-[#7A837C]">可以查看全部订单、对账汇总和商品库存</p>
            </div>
            <div class="mt-5 space-y-2.5">
              <button
                type="button"
                class="w-full py-2.5 rounded-[14px] bg-[#1F8A5B] text-white text-[14px] font-medium hover:bg-[#17744C] transition-colors"
                @click="router.push('/leader/orders')"
              >
                进入团长工作台
              </button>
              <button
                type="button"
                class="w-full py-2 rounded-[14px] text-[12px] text-[#9AA39C] hover:text-red-500 transition-colors"
                @click="leaveLeader"
              >
                退出团长身份
              </button>
            </div>
          </template>

          <template v-else>
            <form class="mt-5 space-y-3.5" @submit.prevent="submitLeader">
              <div>
                <label class="block text-[12px] text-[#7A837C]" for="leaderPasscode">团长口令</label>
                <input
                  id="leaderPasscode"
                  v-model="passcode"
                  type="password"
                  autocomplete="off"
                  placeholder="请输入团长口令"
                  class="mt-1 w-full px-3 py-2.5 rounded-[12px] border text-[14px] outline-none focus:border-[#1F8A5B]"
                  :class="leaderError ? 'border-red-400' : 'border-[#E7E1D5]'"
                  @input="leaderError = ''"
                />
                <p
                  v-if="leaderError"
                  class="mt-2 flex items-center gap-1 text-[12px] text-red-600"
                  role="alert"
                >
                  <CircleAlert :size="13" />
                  <span>{{ leaderError }}</span>
                </p>
              </div>

              <button
                type="submit"
                class="w-full py-2.5 rounded-[14px] bg-[#1F8A5B] text-white text-[14px] font-medium hover:bg-[#17744C] transition-colors"
              >
                验证并进入工作台
              </button>
              <p class="text-[11px] leading-5 text-center text-[#9AA39C]">
                仅团长可查看全部订单与对账汇总。
              </p>
            </form>
          </template>
        </template>

        <button
          type="button"
          class="mt-4 w-full text-center text-[12px] text-[#7A837C] hover:text-[#173D2B] transition-colors"
          @click="router.push('/')"
        >
          先随便逛逛，暂不登录
        </button>
      </div>
    </div>
  </div>
</template>