<script setup>
import { ref, onMounted } from 'vue'
import { users, orders } from '../api/shop'
import { money, useAction } from '../useAction'
import { useSessionStore } from '../stores/session'
import Feedback from './Feedback.vue'
import ConfirmModal from './ConfirmModal.vue'
import PasswordField from './PasswordField.vue'
import OrderDetails from './OrderDetails.vue'
import { useNotices } from '../stores/notices'

const props = defineProps({ tab: String })
const modal = ref()
const repeat = ref('')
const notices = useNotices()
const auth = useSessionStore()
const { busy, error, run } = useAction()
const oldPassword = ref('')
const newPassword = ref('')
const history = ref()
const page = ref(1)
const { busy: loading, error: listError, run: listOrders } = useAction()

function load(pageNumber) {
  return listOrders(async () => {
    order.value = null
    error.value = ''
    page.value = pageNumber
    history.value = (await orders.list(pageNumber, 10)).data
  })
}

onMounted(() => {
  if (props.tab === 'Заказы') {
    load(1)
  }
})

const orderId = ref('')
const order = ref(null)
const userId = ref('')
const notice = ref('')

function changePassword() {
  return run(async () => {
    notice.value = ''
    if (newPassword.value.length < 8) {
      throw new Error('Введите не менее 8 символов.')
    }
    if (repeat.value !== newPassword.value) {
      throw new Error('Пароли не совпадают.')
    }
    await users.password(oldPassword.value, newPassword.value)
    oldPassword.value = newPassword.value = repeat.value = ''
    notices.show('Пароль изменён.')
  })
}

function openOrder(id) {
  orderId.value = id
  findOrder()
}

function findOrder() {
  return run(async () => {
    order.value = null
    notice.value = ''
    order.value = (await orders.get(orderId.value)).data
  })
}

function deactivate() {
  return run(async () => {
    notice.value = ''
    await users.deactivate(userId.value)
    if (Number(userId.value) === auth.profile.id) {
      auth.saveSession(null)
    }
    userId.value = ''
    notice.value = 'Аккаунт отключён.'
  })
}
</script>

<template>
  <fieldset :disabled="busy" class="grid gap-4 my-5">
    <template v-if="tab === 'Заказы'">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="findOrder">
        <label class="flex-1 min-w-32">
          Номер заказа
          <input
            v-model="orderId"
            @input="order = null"
            type="number"
            min="1"
            placeholder="Например, 42"
            required
          />
        </label>
        <button class="primary">Найти заказ</button>
      </form>
      <Feedback :busy="busy" :error="error" />
      <OrderDetails v-if="order" :order="order" />
      <h2>История заказов</h2>
      <Feedback :busy="loading" :error="listError" />
      <button v-if="listError" class="secondary" @click="load(page)">Повторить</button>
      <template v-else-if="history && !loading">
        <p v-if="!history.total">У вас пока нет заказов.</p>
        <button v-for="entry in history.items" :key="entry.id" class="order-row" @click="openOrder(entry.id)">
          <span>№ {{ entry.id }} · {{ new Date(entry.created_at).toLocaleDateString('ru-RU') }}</span>
          <strong>{{ money(entry.total_amount) }}</strong>
        </button>
        <div v-if="history.total > history.page_size" class="flex items-center justify-between">
          <button class="secondary" :disabled="page === 1" @click="load(page - 1)">Назад</button>
          {{ page }} / {{ Math.ceil(history.total / history.page_size) }}
          <button class="secondary" :disabled="page * history.page_size >= history.total" @click="load(page + 1)">
            Далее
          </button>
        </div>
      </template>
    </template>
    <form v-else-if="tab === 'Безопасность'" class="grid gap-4 max-w-md" @submit.prevent="changePassword">
      <h2>Смена пароля</h2>
      <PasswordField label="Текущий пароль" v-model="oldPassword" />
      <PasswordField label="Новый пароль" v-model="newPassword" fresh />
      <p class="text-sm text-slate-500 -mt-2">Не менее 8 символов</p>
      <PasswordField label="Повторите новый пароль" v-model="repeat" fresh />
      <button class="primary">Сохранить пароль</button>
    </form>
    <details v-else-if="auth.profile?.role === 'admin'">
      <summary>Отключить пользователя</summary>
      <form class="grid gap-3 mt-3" @submit.prevent="modal.open()">
        <label>
          ID пользователя
          <input v-model="userId" type="number" min="1" required />
        </label>
        <button class="secondary">Отключить аккаунт</button>
      </form>
    </details>
    <ConfirmModal
      ref="modal"
      title="Отключить пользователя?"
      :description="'Аккаунт № ' + userId"
      confirm="Отключить"
      @confirm="deactivate"
    />
    <p v-if="notice" role="status">{{ notice }}</p>
    <Feedback v-if="tab !== 'Заказы'" :busy="busy" :error="error" />
  </fieldset>
</template>
