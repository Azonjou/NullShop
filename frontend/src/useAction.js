import { ref } from 'vue'

export function useAction() {
  const busy = ref(false)
  const error = ref('')

  async function run(action) {
    if (busy.value) {
      return
    }
    busy.value = true
    error.value = ''
    try {
      await action()
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Не удалось выполнить запрос.'
    } finally {
      busy.value = false
    }
  }

  return { busy, error, run }
}

export const money = value => Number(value).toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })
