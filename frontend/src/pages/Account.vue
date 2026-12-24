<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { users } from '../api/shop'
import { saveSession, session } from '../api/client'
import { useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import AccountTools from '../components/AccountTools.vue'
import SellerProducts from '../components/SellerProducts.vue'
import AdminCategories from '../components/AdminCategories.vue'
import { useSessionStore } from '../stores/session'
import PasswordField from '../components/PasswordField.vue'

const repeat = ref('')
const tab = ref('Профиль')
const auth = useSessionStore()
const roles = { seller: 'Продавец', buyer: 'Покупатель', admin: 'Администратор' }
const route = useRoute()
const router = useRouter()
const register = ref(false)
const email = ref('')
const password = ref('')
const role = ref('buyer')
const { busy, error, run } = useAction()

function toggleRegistration() {
  register.value = !register.value
  repeat.value = ''
  error.value = ''
}

function submit() {
  return run(async () => {
    if (register.value) {
      if (!repeat.value || repeat.value !== password.value) {
        return
      }
      await users.register(email.value, password.value, role.value)
      register.value = false
    }
    const { data } = await users.login(email.value, password.value)
    saveSession(data)
    password.value = repeat.value = ''
    email.value = ''
    tab.value = 'Профиль'
    const id = route.query.product
    await router.replace(
      route.query.next === 'cart' ? '/cart' : typeof id === 'string' && /^\d+$/.test(id) ? '/product/' + id : '/',
    )
  })
}
</script>

<template>
  <div class="mx-auto" :class="session ? 'max-w-2xl' : 'max-w-md'">
    <section class="panel">
      <h1 class="account-title mb-6">{{ session ? 'Аккаунт' : register ? 'Регистрация' : 'Вход' }}</h1>
      <template v-if="session">
        <div class="account-tabs" role="group" aria-label="Разделы аккаунта">
          <button
            v-for="name in ['Профиль', 'Заказы', 'Безопасность']"
            :key="name"
            :aria-pressed="tab === name"
            @click="tab = name"
          >
            {{ name }}
          </button>
        </div>
        <div v-if="tab === 'Профиль'" class="my-5 flex flex-wrap items-center justify-between gap-3">
          <div class="break-all">
            {{ auth.profile?.email }}
            <p class="text-sm text-slate-500">{{ roles[auth.profile?.role] }}</p>
          </div>
          <button class="secondary" @click="saveSession(null)">Выйти</button>
        </div>
        <AccountTools :key="tab" :tab="tab" />
      </template>
      <form v-else @submit.prevent="submit">
        <fieldset :disabled="busy" class="grid gap-4">
          <label>
            Почта
            <input v-model.trim="email" type="email" autocomplete="username" required />
          </label>
          <PasswordField :key="String(register)" label="Пароль" v-model="password" :fresh="register" />
          <PasswordField v-if="register" label="Повторите пароль" v-model="repeat" fresh />
          <p v-if="register && repeat && repeat !== password" role="alert" class="text-red-700">
            Пароли не совпадают.
          </p>
          <label v-if="register">
            Тип аккаунта
            <select v-model="role">
              <option value="buyer">Покупатель</option>
              <option value="seller">Продавец</option>
            </select>
          </label>
          <button class="primary">{{ register ? 'Зарегистрироваться' : 'Войти' }}</button>
          <button type="button" class="secondary" @click="toggleRegistration">
            {{ register ? 'Уже есть аккаунт' : 'Создать аккаунт' }}
          </button>
        </fieldset>
      </form>
      <Feedback :busy="busy" :error="error" />
    </section>
    <SellerProducts v-if="tab === 'Профиль' && auth.profile?.role === 'seller'" />
    <AdminCategories v-if="tab === 'Профиль' && auth.profile?.role === 'admin'" />
  </div>
</template>
