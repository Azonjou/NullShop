import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { session } from '../api/client'
import { cart, orders } from '../api/shop'

import { remember } from '../history'
import { useSessionStore } from './session'
export const useBasketStore = defineStore('basket', () => {
  const basket = ref(null)
  let version = 0
  function invalidate() {
    version++
    basket.value = null
  }
  watch(() => session.value?.refresh_token, invalidate, { flush: 'sync' })

  async function load() {
    const request = ++version
    const { data } = await cart.get()
    if (request === version) basket.value = data
  }
  async function change(action) {
    const owner = session.value?.refresh_token
    await action()
    if (owner !== session.value?.refresh_token) return
    invalidate()
    await load()
  }
  async function checkout() {
    const owner = session.value?.refresh_token
    const { data } = await orders.checkout()
    if (owner === session.value?.refresh_token) {
      invalidate()
      const key = 'orders.' + useSessionStore().profile.id
      remember(key, data.id, undefined, Infinity)
      return data
    }
  }
  return { basket, load, change, checkout }
})
