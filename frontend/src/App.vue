<script setup>
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { session } from './api/client'
const route = useRoute()
const router = useRouter()
watch(session, value => {
  if (!value && route.path === '/cart') router.replace('/account?next=cart')
})
</script>
<template>
  <header class="border-b border-stone-300 bg-white">
    <div class="shell flex flex-wrap items-center justify-between gap-4 py-5">
      <RouterLink to="/" class="brand"><b aria-hidden="true">N</b> NullShop</RouterLink>
      <nav class="flex flex-wrap items-center gap-5 text-sm font-semibold" aria-label="Основное меню">
        <RouterLink to="/">Каталог</RouterLink>
        <RouterLink to="/cart">Корзина</RouterLink>
        <RouterLink to="/account">{{ session ? 'Аккаунт' : 'Войти' }}</RouterLink>
      </nav>
    </div>
  </header>
  <main class="shell py-10 md:py-16"><RouterView :key="route.path" /></main>
</template>
