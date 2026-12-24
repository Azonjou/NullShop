import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useNotices = defineStore('notices', () => {
  const list = ref([])
  let sequence = 0

  function close(id) {
    list.value = list.value.filter(item => item.id !== id)
  }

  function show(text, cart = false) {
    const id = ++sequence
    list.value = [...list.value.filter(item => item.text !== text), { id, text, cart }]
    setTimeout(() => close(id), 4500)
  }

  return { list, show, close }
})
