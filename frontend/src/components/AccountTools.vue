<script setup>
import { ref } from 'vue'
import { users, orders } from '../api/shop'
import { money, useAction } from '../useAction'
import { useSessionStore } from '../stores/session'
import Feedback from './Feedback.vue'
const auth = useSessionStore()
const { busy, error, run } = useAction()
const oldPassword = ref('')
const newPassword = ref('')
const orderId = ref('')
const order = ref(null)
const userId = ref('')
const notice = ref('')
function changePassword() {
  return run(async () => {
    notice.value = ''
    await users.password(oldPassword.value, newPassword.value)
    oldPassword.value = newPassword.value = ''
    notice.value = 'Пароль изменён.'
  })
}
function findOrder() {
  return run(async () => {
    order.value = null
    notice.value = ''
    order.value = (await orders.get(orderId.value)).data
  })
}
function deactivate() {
  if (!window.confirm('Отключить аккаунт № ' + userId.value + '?')) return
  return run(async () => {
    notice.value = ''
    await users.deactivate(userId.value)
    if (Number(userId.value) === auth.profile.id) auth.saveSession(null)
    userId.value = ''
    notice.value = 'Аккаунт отключён.'
  })
}
</script>
<template>
  <fieldset :disabled="busy" class="grid gap-4 my-5">
    <details><summary>Посмотреть заказ по номеру</summary>
      <form class="grid gap-3 mt-3" @submit.prevent="findOrder">
        <label>Номер заказа<input v-model="orderId" type="number" min="1" required></label>
        <button class="secondary">Найти заказ</button>
      </form>
      <article v-if="order" class="grid gap-2 mt-4">
        <h2>Заказ № {{ order.id }}</h2>
        <p v-for="item in order.items" :key="item.id">{{ item.product?.name || 'Товар № ' + item.product_id }} · {{ item.quantity }} × {{ money(item.unit_price) }}</p>
        <strong>Итого {{ money(order.total_amount) }}</strong>
      </article>
    </details>
    <details><summary>Сменить пароль</summary>
      <form class="grid gap-3 mt-3" @submit.prevent="changePassword">
        <label>Текущий пароль<input v-model="oldPassword" type="password" minlength="8" autocomplete="current-password" required></label>
        <label>Новый пароль<input v-model="newPassword" type="password" minlength="8" autocomplete="new-password" required></label>
        <button class="secondary">Сохранить пароль</button>
      </form>
    </details>
    <details v-if="auth.profile?.role === 'admin'"><summary>Отключить пользователя</summary>
      <form class="grid gap-3 mt-3" @submit.prevent="deactivate">
        <label>ID пользователя<input v-model="userId" type="number" min="1" required></label><button class="secondary">Отключить аккаунт</button>
      </form>
    </details>
    <p v-if="notice" role="status">{{ notice }}</p>
    <Feedback :busy="busy" :error="error" />
  </fieldset>
</template>
