import { reactive, computed } from 'vue'

const LEADER_KEY = 'xiandao:leader:v1'
const BUYER_KEY = 'xiandao:buyer:v1'
const STUDENT_KEY = 'xiandao:student:v1'

/**
 * 团长口令（演示用）。
 * 注意：前端校验只适合演示，不具备真实安全性；正式环境应由后端校验并签发登录态。
 */
export const LEADER_PASSCODE = 'xiandao2026'

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function saveJson(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 忽略存储异常
  }
}

// 团长登录态存 sessionStorage：关闭标签页即失效，避免共用电脑时一直停留在团长身份
function loadLeader() {
  try {
    return sessionStorage.getItem(LEADER_KEY) === '1'
  } catch {
    return false
  }
}

const state = reactive({
  isLeader: loadLeader(),
  buyer: loadJson(BUYER_KEY, { name: '', phone: '', dorm: '' }),
  student: loadJson(STUDENT_KEY, { name: '', phone: '' })
})

export function useUser() {
  const isLeader = computed(() => state.isLeader)
  const isStudent = computed(() => !!state.student.name)
  const buyer = computed(() => state.buyer)
  const student = computed(() => state.student)

  /** 口令正确返回 true 并写入 sessionStorage，否则返回 false */
  function loginLeader(passcode) {
    if (String(passcode || '').trim() !== LEADER_PASSCODE) return false
    state.isLeader = true
    try {
      sessionStorage.setItem(LEADER_KEY, '1')
    } catch {
      // 隐私模式下写入失败时，本次会话内仍然视为已登录
    }
    return true
  }

  function logoutLeader() {
    state.isLeader = false
    try {
      sessionStorage.removeItem(LEADER_KEY)
    } catch {
      // 忽略
    }
  }

  /** 学生登录（演示版）：用姓名 + 手机号识别本人订单 */
  function loginStudent({ name, phone }) {
    const profile = {
      name: String(name || '').trim(),
      phone: String(phone || '').trim()
    }
    state.student = profile
    saveJson(STUDENT_KEY, profile)
    saveBuyer(profile)
    return profile
  }

  function logoutStudent() {
    state.student = { name: '', phone: '' }
    saveJson(STUDENT_KEY, null)
  }

  function saveBuyer(profile) {
    state.buyer = { ...state.buyer, ...profile }
    saveJson(BUYER_KEY, state.buyer)
  }

  return {
    isLeader,
    isStudent,
    buyer,
    student,
    loginLeader,
    logoutLeader,
    loginStudent,
    logoutStudent,
    saveBuyer
  }
}
