import { computed, ref } from 'vue'
import { createPinia, defineStore } from 'pinia'

export const pinia = createPinia()
const key = 'nullshop.session'

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    return saved?.access_token && saved?.refresh_token ? saved : null
  } catch {
    return null
  }
}

export const useSessionStore = defineStore('session', () => {
  const session = ref(readSession())
  const profile = computed(() => {
    try {
      const payload = session.value.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const bytes = Uint8Array.from(atob(payload), char => char.charCodeAt(0))
      const { id, role, sub: email } = JSON.parse(new TextDecoder().decode(bytes))
      return { id, role, email }
    } catch {
      return null
    }
  })

  function saveSession(tokens) {
    session.value = tokens
    if (tokens) {
      sessionStorage.setItem(key, JSON.stringify(tokens))
    } else {
      sessionStorage.removeItem(key)
    }
  }

  return { session, profile, saveSession }
})
