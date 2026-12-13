<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { categories, products } from '../api/shop'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Photo from '../components/Photo.vue'

const route = useRoute()
const router = useRouter()
const { busy, error, run } = useAction()
const categoryList = ref([])
const result = ref()
const category = Number(route.query.category_id) || undefined
const stock = route.query.in_stock === 'true'
const minPrice = ref(route.query.min_price || '')
const maxPrice = ref(route.query.max_price || '')
const search = typeof route.query.search === 'string' ? route.query.search.trim() : ''
const page = Math.max(1, parseInt(route.query.page, 10) || 1)
function update(params) {
  router.push({ path: '/', query: { ...route.query, page: undefined, ...params } })
}
function load() {
  return run(async () => {
    const [pageData, categoryData] = await Promise.all([
      products.list({ search: search || undefined, category_id: category, min_price: route.query.min_price, max_price: route.query.max_price, in_stock: stock || undefined, page, page_size: 12 }), categories.list(),
    ])
    result.value = pageData.data
    categoryList.value = categoryData.data
  })
}
onMounted(load)
</script>
<template>
  <div class="catalog-heading"><h1>{{ search ? 'Поиск по запросу «' + search + '»' : 'Каталог товаров' }}</h1>
    <span v-if="result">Найдено товаров · {{ result.total }}</span>
  </div>
  <div class="filters">
    <label class="category-filter">Категория
      <select :value="category || ''" @change="update({ category_id: $event.target.value || undefined })"><option value="">Все категории</option><option v-for="c in categoryList" :key="c.id" :value="c.id">{{ c.name }}</option></select>
    </label>
    <label class="stock-filter"><input type="checkbox" :checked="stock" @change="update({ in_stock: $event.target.checked ? 'true' : undefined })">В наличии</label>
    <form class="flex flex-wrap items-end gap-2" @submit.prevent="update({ min_price: minPrice === '' ? undefined : minPrice, max_price: maxPrice === '' ? undefined : maxPrice })">
      <label>Цена от, ₽<input class="w-28" v-model="minPrice" type="number" min="0" :max="maxPrice === '' ? undefined : maxPrice" step="0.01"></label>
      <label>Цена до, ₽<input class="w-28" v-model="maxPrice" type="number" :min="minPrice || 0" step="0.01"></label>
      <button class="secondary">Применить</button>
    </form>
  </div>
  <Feedback :busy="busy" :error="error" />
  <button v-if="error" class="secondary" @click="load">Повторить</button>
  <section v-if="result && !busy && !error">
    <p v-if="!result.items.length" class="panel">Товаров по этому запросу пока нет. <RouterLink class="back" to="/">Сбросить фильтры</RouterLink></p>
    <div class="product-grid">
      <RouterLink v-for="product in result.items" :key="product.id" :to="'/product/' + product.id" class="product-card">
        <Photo :product="product" />
        <div class="card-info"><strong>{{ money(product.price) }}</strong>
          <small>{{ categoryList.find(c => c.id === product.category_id)?.name }}</small>
          <h2>{{ product.name }}</h2>
          <span class="availability" :class="{ available: product.stock > 0 }">{{ product.stock ? 'В наличии' : 'Распродано' }}</span>
        </div>
      </RouterLink>
    </div>
    <div v-if="result.total > result.page_size" class="mt-6 flex items-center justify-center gap-4">
      <button class="secondary" :disabled="page <= 1" @click="update({ page: page - 1 })">Назад</button>
      {{ page }} / {{ Math.ceil(result.total / result.page_size) }}
      <button class="secondary" :disabled="page * result.page_size >= result.total" @click="update({ page: page + 1 })">Далее</button>
    </div>
  </section>
</template>
