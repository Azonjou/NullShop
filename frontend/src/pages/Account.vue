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
const auth = useSessionStore()
const roles = { seller: 'Продавец', buyer: 'Покупатель', admin: 'Администратор' }
const route = useRoute()
const router = useRouter()
const register = ref(false)
const email = ref('')
const password = ref('')
const role = ref('buyer')
const { busy, error, run } = useAction()
function submit() {
  return run(async () => {
    if (register.value) {
      await users.register(email.value, password.value, role.value)
      register.value = false
    }
    const { data } = await users.login(email.value, password.value)
    saveSession(data)
    password.value = ''
    const id = route.query.product
    await router.replace(route.query.next === 'cart' ? '/cart' : typeof id === 'string' && /^\d+$/.test(id) ? '/product/' + id : '/')
  })
}
</script>
<template>
  <div class="mx-auto" :class="session ? 'max-w-2xl' : 'max-w-md'">
  <section class="panel">
    <h1 class="account-title mb-6">{{ session ? 'Аккаунт' : register ? 'Регистрация' : 'Вход' }}</h1>
    <template v-if="session">
      <p>{{ auth.profile?.email }} · {{ roles[auth.profile?.role] }}</p>
      <AccountTools />
      <button class="secondary" @click="saveSession(null)">Выйти</button>
    </template>
    <form v-else @submit.prevent="submit">
      <fieldset :disabled="busy" class="grid gap-4">
        <label>Почта<input v-model.trim="email" type="email" autocomplete="username" required></label>
        <label>Пароль<input v-model="password" type="password" :autocomplete="register ? 'new-password' : 'current-password'" :minlength="register ? 8 : undefined" required></label>
        <label v-if="register">Тип аккаунта<select v-model="role"><option value="buyer">Покупатель</option><option value="seller">Продавец</option></select></label>
        <button class="primary">{{ register ? 'Зарегистрироваться' : 'Войти' }}</button>
        <button type="button" class="secondary" @click="register = !register; error = ''">{{ register ? 'Уже есть аккаунт' : 'Создать аккаунт' }}</button>
      </fieldset>
    </form>
    <Feedback :busy="busy" :error="error" />
  </section>
  <SellerProducts v-if="auth.profile?.role === 'seller'" />
  <AdminCategories v-if="auth.profile?.role === 'admin'" />
  </div>
</template>
