import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { session } from '../api/client'
import { cart, orders, products } from '../api/shop'
import { useSessionStore } from './session'
import { useNotices } from './notices'

const key = 'nullshop.guest'
const positive = n => Number.isSafeInteger(n) && n > 0

function readGuest() {
  try {
    const rows = JSON.parse(localStorage.getItem(key))
    return rows.filter(r => positive(r?.id) && positive(r.quantity))
  } catch {
    return []
  }
}

function persist(rows) {
  try {
    localStorage.setItem(key, JSON.stringify(rows))
  } catch {
    throw new Error('Для гостевой корзины разрешите сохранение данных сайта.')
  }
}

async function guestBasket() {
  const items = await Promise.all(
    readGuest().map(async ({ id, quantity }) => {
      try {
        const { data: product } = await products.get(id)
        return { id, quantity, product }
      } catch (error) {
        if (error.status !== 404) {
          throw error
        }
        return { id, quantity, product: { id, name: 'Недоступный товар № ' + id, stock: 0, price: 0 } }
      }
    }),
  )
  return {
    items,
    total_quantity: items.reduce((sum, i) => sum + i.quantity, 0),
    total_price: items.reduce((sum, i) => sum + Math.round(i.product.price * 100) * i.quantity, 0) / 100,
  }
}

export const useBasketStore = defineStore('basket', () => {
  const auth = useSessionStore()
  const notices = useNotices()
  const basket = ref(null)
  const busy = ref(false)
  const error = ref('')
  const unavailable = ref([])
  let generation = 0
  let pending

  async function merge(current) {
    const user = auth.profile.id
    let rows = readGuest()
    const skipped = []
    let server = (await cart.get()).data
    for (const row of [...rows]) {
      if (!current()) {
        return
      }
      const existing = server.items.find(i => i.product.id === row.id)
      const have = existing?.quantity || 0
      let product = existing?.product
      if (!product) {
        try {
          product = (await products.get(row.id)).data
        } catch (cause) {
          if (cause.status !== 404) {
            throw cause
          }
          skipped.push(row.id)
          continue
        }
      }
      if (!current()) {
        return
      }
      // Сохраняем цель до POST, чтобы пережить потерю ответа и перезагрузку.
      const wanted = row.user === user && positive(row.target) ? row.target : have + row.quantity
      const target = Math.min(wanted, product.stock)
      if (wanted > target) {
        notices.show(product.name + ': доступно только ' + product.stock + ' шт.')
      }
      if (!target) {
        skipped.push(row.id)
        continue
      }
      if (target > have) {
        Object.assign(row, { user, target })
        persist(rows)
        try {
          await cart.add(row.id, target - have)
        } catch (failure) {
          if (!current()) {
            return
          }
          server = (await cart.get()).data
          if (!server.items.some(i => i.product.id === row.id && i.quantity >= target)) {
            throw failure
          }
        }
      }
      if (!current()) {
        return
      }
      rows = rows.filter(r => r !== row)
      persist(rows)
    }
    if (current()) {
      unavailable.value = skipped
    }
  }

  function run(action) {
    if (busy.value) {
      return pending
    }
    const version = generation
    const current = () => version === generation
    busy.value = true
    error.value = ''
    pending = (async () => {
      try {
        const result = await action(current)
        if (current()) {
          return result
        }
      } catch (cause) {
        if (current()) {
          error.value = cause.message
        }
      } finally {
        if (current()) {
          busy.value = false
        }
      }
    })()
    return pending
  }

  function load() {
    return run(async current => {
      let data
      if (!session.value) {
        data = await guestBasket()
      } else {
        if (readGuest().length) {
          await merge(current)
        }
        if (!current()) {
          return
        }
        data = (await cart.get()).data
      }
      if (current()) {
        basket.value = data
      }
    })
  }
  watch(
    () => session.value?.refresh_token,
    () => {
      unavailable.value = []
      generation++
      busy.value = false
      basket.value = null
      load()
    },
    { immediate: true, flush: 'sync' },
  )

  function change(product, quantity, add = false) {
    if (busy.value || error.value) {
      return
    }
    return run(async current => {
      if (session.value) {
        if (!product) {
          await cart.clear()
        } else if (!quantity) {
          await cart.remove(product.id)
        } else if (add) {
          await cart.add(product.id)
        } else {
          await cart.setQuantity(product.id, quantity)
        }
      } else {
        const rows = product ? readGuest().filter(r => r.id !== product.id) : []
        if (quantity) {
          rows.push({ id: product.id, quantity })
        }
        persist(rows)
      }
      if (!current()) {
        return
      }
      const data = session.value ? (await cart.get()).data : await guestBasket()
      if (current()) {
        basket.value = data
        if (add) {
          notices.show('Товар добавлен.', true)
        }
      }
    })
  }

  function checkout() {
    if (!session.value || busy.value || error.value) {
      return
    }
    return run(async current => {
      const { data } = await orders.checkout()
      if (current()) {
        basket.value = null
      }
      return data
    })
  }

  function discardUnavailable() {
    return run(async () => {
      persist(readGuest().filter(row => !unavailable.value.includes(row.id)))
      unavailable.value = []
    })
  }

  return { basket, busy, error, load, change, checkout, unavailable, discardUnavailable }
})
