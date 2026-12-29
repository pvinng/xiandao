<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, User, CircleAlert, Check } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { validateBuyerField } from '../data/models'
import { resolveImage } from '../utils/format'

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
  <div class="page-rise">
    <AppHeader title="登录" subtitle="学生登录后下单、查订单；团长登录后进入工作台" />

    <div class="px-4 pt-5 pb-10 lg:px-0 lg:pt-8 lg:max-w-[1040px] lg:mx-auto">
      <div class="lg:grid lg:grid-cols-[1fr_420px] lg:gap-7 lg:items-stretch">
        <!-- 电脑端左侧品牌板 -->
        <div
          class="hidden lg:flex relative overflow-hidden flex-col justify-between rounded-[32px] hero-surface p-10 min-h-[540px] text-white shadow-[0_28px_64px_-36px_rgba(20,59,42,0.75)]"
        >
          <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
          <img
            :src="resolveImage('images/fruits/hero.jpg')"
            alt=""
            aria-hidden="true"
            class="absolute -right-20 -bottom-16 w-[330px] h-[280px] object-cover rounded-[36px] opacity-20 rotate-[-7deg]"
          />
          <div class="relative z-10">
            <div class="flex w-fit items-center gap-3">
              <span class="w-10 h-10 rounded-[14px] bg-[#F7F3EA] flex items-center justify-center">
                <svg viewBox="0 0 24 24" class="w-[22px] h-[22px]" fill="none" aria-hidden="true">
                  <path
                    d="M12 3.8c4.6 2.3 7.2 6 7.2 10.5 0 4.1-2.9 7.2-7.2 8.5-4.3-1.3-7.2-4.4-7.2-8.5 0-4.5 2.6-8.2 7.2-10.5Z"
                    fill="#1F8A5B"
                  />
                  <path d="M12 5.4v14.8" stroke="#F7F3EA" stroke-width="1.7" stroke-linecap="round" />
                </svg>
              </span>
              <span class="font-display text-[22px] text-white">鲜到</span>
              <span class="ml-1 text-[9.5px] tracking-[0.22em] text-[#BFD8C8]">校园水果团购</span>
            </div>

            <p class="mt-10 eyebrow eyebrow-light">WELCOME TO XIANGDAO</p>
            <h2 class="mt-4 font-display text-[38px] leading-[1.32] text-white">
              把拼团和订单，<br />都理得清楚一点
            </h2>
            <p class="mt-4 max-w-[360px] text-[13.5px] leading-7 text-[#C9DDD0]">
              学生用姓名和手机号登录，下单后可在「我的订单」查看进度；团长用口令进入工作台，处理订单和库存。
            </p>
          </div>

          <ul class="relative z-10 mt-10 space-y-3 text-[12.5px] text-[#D6E5DA]">
            <li class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[#BFD8C8]">
                <Check :size="12" />
              </span>
              实拍水果图与清晰规格
            </li>
            <li class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[#BFD8C8]">
                <Check :size="12" />
              </span>
              拼团口令邀请同学一起下单
            </li>
            <li class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[#BFD8C8]">
                <Check :size="12" />
              </span>
              订单状态实时查看，取货更省心
            </li>
          </ul>
        </div>

        <!-- 登录卡片 -->
        <div
          class="w-full max-w-[440px] mx-auto lg:max-w-none lg:mx-0 rounded-[28px] bg-[#FFFDF8] p-5 lg:p-7 border border-[#143B2A]/10 shadow-[0_24px_58px_-36px_rgba(20,59,42,0.45)] self-center"
        >
          <div class="grid grid-cols-2 gap-1 rounded-full bg-[#F4F0E7] p-1.5">
            <button
              type="button"
              class="h-10 rounded-full text-[13.5px] inline-flex items-center justify-center gap-1.5"
              :class="tab === 'student' ? 'bg-[#173D2B] text-white font-semibold shadow-[0_8px_18px_-12px_rgba(20,59,42,0.8)]' : 'text-[#6E7B73] font-medium hover:text-[#143B2A]'"
              @click="switchTab('student')"
            >
              <User :size="15" />
              <span>学生登录</span>
            </button>
            <button
              type="button"
              class="h-10 rounded-full text-[13.5px] inline-flex items-center justify-center gap-1.5"
              :class="tab === 'leader' ? 'bg-[#173D2B] text-white font-semibold shadow-[0_8px_18px_-12px_rgba(20,59,42,0.8)]' : 'text-[#6E7B73] font-medium hover:text-[#143B2A]'"
              @click="switchTab('leader')"
            >
              <Lock :size="14" />
              <span>团长登录</span>
            </button>
          </div>

          <div
            v-if="hasRedirect"
            class="mt-4 rounded-2xl bg-[#FBF4EB] border border-[#F1DFCF] px-4 py-2.5 text-[11.5px] leading-5 text-[#76513A]"
          >
            登录后会自动回到刚才的页面。
          </div>

          <!-- 学生登录 -->
          <template v-if="tab === 'student'">
            <template v-if="isStudent">
              <div class="mt-7 text-center">
                <div class="w-14 h-14 mx-auto rounded-full bg-[#E8F0E9] border border-[#D4E5D9] flex items-center justify-center text-[#1F8A5B]">
                  <User :size="23" />
                </div>
                <p class="mt-3.5 font-display text-[20px] text-[#143B2A]">已登录：{{ student.name }}</p>
                <p class="mt-1 text-[12px] text-[#8B978E]">{{ student.phone }}</p>
              </div>
              <div class="mt-6 space-y-3">
                <RouterLink to="/orders" class="btn-ink w-full">查看我的订单</RouterLink>
                <button type="button" class="btn-outline w-full" @click="router.push('/')">继续逛逛</button>
                <button
                  type="button"
                  class="w-full py-2 text-[12px] text-[#9AA59C] hover:text-[#B44A3A]"
                  @click="leaveStudent"
                >
                  退出学生登录
                </button>
              </div>
            </template>

            <template v-else>
              <form class="mt-6 space-y-4" @submit.prevent="submitStudent">
                <div>
                  <label class="field-label" for="loginName">姓名</label>
                  <input
                    id="loginName"
                    v-model="form.name"
                    type="text"
                    maxlength="20"
                    placeholder="例如：罗同学"
                    class="field-input"
                    :class="{ 'is-error': errors.name }"
                    @blur="check('name')"
                    @input="onStudentInput('name')"
                  />
                  <p v-if="errors.name" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.name }}</p>
                </div>

                <div>
                  <label class="field-label" for="loginPhone">手机号</label>
                  <input
                    id="loginPhone"
                    v-model="form.phone"
                    type="tel"
                    inputmode="numeric"
                    maxlength="11"
                    placeholder="11 位手机号，用于查订单"
                    class="field-input"
                    :class="{ 'is-error': errors.phone }"
                    @blur="check('phone')"
                    @input="onStudentInput('phone')"
                  />
                  <p v-if="errors.phone" class="mt-1.5 text-[11px] text-[#B44A3A]">{{ errors.phone }}</p>
                </div>

                <p
                  v-if="studentError"
                  class="flex items-center gap-1.5 text-[12px] text-[#B44A3A]"
                  role="alert"
                >
                  <CircleAlert :size="13" />
                  <span>{{ studentError }}</span>
                </p>

                <button type="submit" class="btn-ink w-full h-12">登录并继续</button>
                <p class="text-[10.5px] leading-5 text-center text-[#9AA59C]">
                  演示版登录：用姓名和手机号识别本人订单，不会验证短信验证码。
                </p>
              </form>
            </template>
          </template>

          <!-- 团长登录 -->
          <template v-else>
            <template v-if="isLeader">
              <div class="mt-7 text-center">
                <div class="w-14 h-14 mx-auto rounded-full bg-[#E8F0E9] border border-[#D4E5D9] flex items-center justify-center text-[#1F8A5B]">
                  <Lock :size="21" />
                </div>
                <p class="mt-3.5 font-display text-[20px] text-[#143B2A]">已验证团长身份</p>
                <p class="mt-1.5 text-[12px] text-[#8B978E]">可以查看全部订单、对账汇总和商品库存</p>
              </div>
              <div class="mt-6 space-y-3">
                <button type="button" class="btn-ink w-full" @click="router.push('/leader/orders')">
                  进入团长工作台
                </button>
                <button
                  type="button"
                  class="w-full py-2 text-[12px] text-[#9AA59C] hover:text-[#B44A3A]"
                  @click="leaveLeader"
                >
                  退出团长身份
                </button>
              </div>
            </template>

            <template v-else>
              <form class="mt-6 space-y-4" @submit.prevent="submitLeader">
                <div>
                  <label class="field-label" for="leaderPasscode">团长口令</label>
                  <input
                    id="leaderPasscode"
                    v-model="passcode"
                    type="password"
                    autocomplete="off"
                    placeholder="请输入团长口令"
                    class="field-input"
                    :class="{ 'is-error': leaderError }"
                    @input="leaderError = ''"
                  />
                  <p
                    v-if="leaderError"
                    class="mt-2 flex items-center gap-1.5 text-[12px] text-[#B44A3A]"
                    role="alert"
                  >
                    <CircleAlert :size="13" />
                    <span>{{ leaderError }}</span>
                  </p>
                </div>

                <button type="submit" class="btn-ink w-full h-12">验证并进入工作台</button>
                <p class="text-[10.5px] leading-5 text-center text-[#9AA59C]">
                  仅团长可查看全部订单与对账汇总。
                </p>
              </form>
            </template>
          </template>

          <div class="mt-5 pt-4 border-t border-[#143B2A]/8 text-center">
            <button
              type="button"
              class="text-[11.5px] text-[#8B978E] hover:text-[#143B2A]"
              @click="router.push('/')"
            >
              先随便逛逛，暂不登录
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
