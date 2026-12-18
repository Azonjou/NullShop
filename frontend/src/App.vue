<script setup>
import Notifications from './components/Notifications.vue'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { session } from './api/client'
import { useBasketStore } from './stores/basket'
const basketStore = useBasketStore()
watch(() => session.value?.refresh_token, token => {
  if (token) basketStore.load().catch(() => {})
}, { immediate: true })
const route = useRoute()
const router = useRouter()
const search = ref('')
watch(() => route.fullPath, () => {
  search.value = typeof route.query.search === 'string' ? route.query.search : ''
}, { immediate: true })
function submitSearch() {
  router.push({ path: '/', query: { ...(route.path === '/' ? route.query : {}), search: search.value.trim() || undefined, page: undefined } })
}
watch(session, value => {
  if (!value && route.path === '/cart') router.replace('/account?next=cart')
})
</script>
<template>
  <Notifications />
  <header class="store-header"><div class="shell toolbar">
    <RouterLink to="/" class="brand">Null<span>Shop</span></RouterLink>
    <RouterLink to="/" class="catalog-link primary"><svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h13M3 18h18"/></svg>Каталог</RouterLink>
    <form class="searchbar" role="search" @submit.prevent="submitSearch">
      <input v-model="search" type="search" aria-label="Поиск товаров" placeholder="Искать на NullShop">
      <button aria-label="Найти"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button>
    </form>
    <nav aria-label="Основное меню">
      <RouterLink to="/account"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>{{ session ? 'Аккаунт' : 'Войти' }}</RouterLink>
      <RouterLink to="/cart"><svg viewBox="0 0 24 24"><path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg><span>Корзина <b v-if="basketStore.basket?.total_quantity">{{ basketStore.basket.total_quantity }}</b></span></RouterLink>
    </nav>
  </div></header>
  <main class="shell py-8"><RouterView :key="route.path === '/' ? route.fullPath : route.path" /></main>
</template>
