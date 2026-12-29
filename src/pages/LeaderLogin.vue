<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, ArrowLeft, CircleAlert } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'

const route = useRoute()
const router = useRouter()
const { isLeader, loginLeader, logoutLeader } = useUser()
const { show } = useToast()

const passcode = ref('')
const errorMsg = ref('')

function submit() {
  errorMsg.value = ''
  if (!passcode.value.trim()) {
    errorMsg.value = '请输入团长口令'
    return
  }
  if (!loginLeader(passcode.value)) {
    errorMsg.value = '口令不正确，请核对后重试'
    return
  }
  passcode.value = ''
  show('已进入团长模式', 'success')
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  router.replace(redirect.startsWith('/leader/') ? redirect : '/leader/orders')
}

function logout() {
  logoutLeader()
  show('已退出团长身份', 'info')
  router.replace('/')
}
</script>

<template>
  <AppHeader title="团长入口" subtitle="仅团长可查看全部订单">
    <template #right>
      <button
        type="button"
        class="shrink-0 inline-flex items-center gap-1 px-1 py-1 text-[12px] text-gray-500 hover:text-gray-700"
        @click="router.push('/')"
      >
        <ArrowLeft :size="13" />
        <span>首页</span>
      </button>
    </template>
  </AppHeader>

  <div class="px-4 pt-10 lg:px-8 lg:pt-8 lg:pb-10 lg:max-w-[440px] lg:mx-auto lg:mt-8 lg:bg-white lg:rounded-[24px] flex flex-col items-center text-center">
    <div class="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
      <Lock :size="20" />
    </div>

    <template v-if="isLeader">
      <p class="mt-3 text-[14px] text-gray-700">已验证团长身份</p>
      <p class="mt-1 text-[12px] text-gray-400">可以查看全部订单与对账汇总</p>
      <button
        type="button"
        class="mt-5 w-full max-w-[260px] py-2.5 rounded-[14px] bg-green-600 text-white text-[14px] font-medium"
        @click="router.push('/leader/orders')"
      >
        进入团长订单
      </button>
      <button
        type="button"
        class="mt-2.5 w-full max-w-[260px] py-2.5 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="logout"
      >
        退出团长身份
      </button>
    </template>

    <template v-else>
      <p class="mt-3 text-[14px] text-gray-700">需要团长口令</p>
      <p class="mt-1 text-[12px] leading-5 text-gray-400 max-w-[260px]">
        验证通过后才能查看全部订单与对账汇总。
      </p>

      <form class="mt-5 w-full max-w-[260px]" @submit.prevent="submit">
        <input
          v-model="passcode"
          type="password"
          autocomplete="off"
          placeholder="请输入口令"
          class="w-full px-3 py-2.5 rounded-lg border text-[14px] text-center outline-none focus:border-green-500"
          :class="errorMsg ? 'border-red-400' : 'border-gray-200'"
          @input="errorMsg = ''"
        />
        <p
          v-if="errorMsg"
          class="mt-2 flex items-center justify-center gap-1 text-[12px] text-red-600"
          role="alert"
        >
          <CircleAlert :size="13" />
          <span>{{ errorMsg }}</span>
        </p>
        <button
          type="submit"
          class="mt-3 w-full py-2.5 rounded-[14px] bg-green-600 text-white text-[14px] font-medium"
        >
          验证并进入
        </button>
      </form>

      <button
        type="button"
        class="mt-2.5 w-full max-w-[260px] py-2.5 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="router.push('/')"
      >
        返回首页
      </button>
    </template>
  </div>
</template>
