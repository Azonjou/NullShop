<script setup>
import Notifications from './components/Notifications.vue'
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { session } from './api/client'
import { useBasketStore } from './stores/basket'
import { read, save, remember } from './history'
import { useCompare } from './stores/compare'

const basketStore = useBasketStore()
const compare = useCompare()
const route = useRoute()
const router = useRouter()
const search = ref('')
const recent = ref(read('search', item => typeof item === 'string' && item.trim()).slice(0, 5))
const open = ref(false)
const scrolled = ref(false)

function updateScroll() {
  scrolled.value = window.scrollY > window.innerHeight
}

function top() {
  window.scrollTo(0, 0)
}

onMounted(() => window.addEventListener('scroll', updateScroll))
onUnmounted(() => window.removeEventListener('scroll', updateScroll))

watch(
  () => route.fullPath,
  () => {
    open.value = false
    search.value = typeof route.query.search === 'string' ? route.query.search : ''
  },
  { immediate: true },
)

function selectSearch(term) {
  search.value = term
  submitSearch()
}

function removeSearch(term) {
  recent.value = save(
    'search',
    recent.value.filter(t => t !== term),
  )
}

function submitSearch() {
  open.value = false
  if (search.value.trim()) {
    recent.value = remember('search', search.value.trim(), recent.value)
  }
  router.push({
    path: '/',
    query: {
      ...(route.path === '/' ? route.query : {}),
      search: search.value.trim() || undefined,
      page: undefined,
    },
  })
}
</script>

<template>
  <header class="store-header">
    <div class="shell toolbar">
      <RouterLink to="/" class="brand">
        Null<span>Shop</span>
      </RouterLink>
      <RouterLink to="/" class="catalog-link primary">
        <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h13M3 18h18" /></svg>
        Каталог
      </RouterLink>
      <form
        class="searchbar"
        role="search"
        @focusout="!$event.currentTarget.contains($event.relatedTarget) && (open = false)"
        @keydown.esc="open = false"
        @submit.prevent="submitSearch"
      >
        <input
          v-model="search"
          autocomplete="off"
          @focus="open = true"
          @click="open = true"
          @input="open = false"
          type="search"
          aria-label="Поиск товаров"
          placeholder="Искать на NullShop"
        />
        <button aria-label="Найти">
          <svg viewBox="0 0 24 24">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 5 5" />
          </svg>
        </button>
        <div v-if="open && recent.length" class="search-history panel">
          <div v-for="term in recent" :key="term" class="flex items-center">
            <button class="flex-1 text-left break-all" type="button" @click="selectSearch(term)">
              {{ term }}
            </button>
            <button type="button" :aria-label="'Удалить ' + term" @click="removeSearch(term)">×</button>
          </div>
          <button type="button" @click="recent = save('search', [])">Очистить историю</button>
        </div>
      </form>
      <nav aria-label="Основное меню">
        <RouterLink to="/compare">
          <svg viewBox="0 0 24 24"><path d="M5 20V9M12 20V3M19 20V13" /></svg>
          <span>Сравнение {{ compare.items.length || '' }}</span>
        </RouterLink>
        <RouterLink to="/account">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          {{ session ? 'Аккаунт' : 'Войти' }}
        </RouterLink>
        <RouterLink to="/cart">
          <svg viewBox="0 0 24 24">
            <path d="M2 3h3l3 13h11l3-10H6" />
            <circle cx="9" cy="21" r="1" />
            <circle cx="18" cy="21" r="1" />
          </svg>
          <span>
            Корзина
            <b v-if="basketStore.basket?.total_quantity">{{ basketStore.basket.total_quantity }}</b>
          </span>
        </RouterLink>
      </nav>
    </div>
  </header>
  <RouterLink
    v-if="basketStore.error && route.path !== '/cart'"
    class="shell block py-2 text-red-700 underline"
    to="/cart"
  >
    Не удалось обновить корзину. Перейти к повторной попытке
  </RouterLink>
  <Notifications />
  <main class="shell py-8"><RouterView :key="route.path === '/' ? route.fullPath : route.path" /></main>
  <div v-if="scrolled" class="to-top"><button class="secondary" @click="top">↑ Наверх</button></div>
</template>
