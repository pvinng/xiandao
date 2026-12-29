<script setup>
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()
</script>

<template>
  <div class="page-rise">
    <AppHeader title="页面不存在" subtitle="404 · 没有找到这个页面" />
    <div class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[620px] lg:mx-auto">
      <div class="paper-card">
        <EmptyState text="没有这个页面" hint="可能链接输错了，回首页看看当季水果">
          <button type="button" class="btn-primary h-10 !min-h-[40px] !px-6 text-[13px]" @click="router.push('/')">
            回首页
          </button>
        </EmptyState>
      </div>
    </div>
  </div>
</template>
