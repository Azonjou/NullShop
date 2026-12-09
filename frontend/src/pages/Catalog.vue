<script setup>
import { onMounted, ref } from 'vue'
import { categories, products } from '../api/shop'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Photo from '../components/Photo.vue'

const { busy, error, run } = useAction()
const categoryList = ref([])
const result = ref()
const search = ref('')
const category = ref()
const stock = ref(false)
let applied = {}
function load(page = 1) {
  return run(async () => {
    if (page === 1) applied = { search: search.value.trim() || undefined, category_id: category.value, in_stock: stock.value || undefined }
    const [pageData, categoryData] = await Promise.all([
      products.list({ ...applied, page, page_size: 12 }), categories.list(),
    ])
    result.value = pageData.data
    categoryList.value = categoryData.data
  })
}
onMounted(() => load())
</script>
<template>
  <h1 class="mb-8">Каталог товаров</h1>
  <form class="panel mb-8" @submit.prevent="load()">
    <fieldset :disabled="busy" class="grid items-end gap-4 md:grid-cols-[2fr_1.2fr_auto_auto]">
      <label>Поиск<input v-model="search" type="search" placeholder="Название товара"></label>
      <label>Категория<select v-model="category"><option :value="undefined">Все категории</option><option v-for="c in categoryList" :key="c.id" :value="c.id">{{ c.name }}</option></select></label>
      <label class="flex items-center py-3"><input v-model="stock" type="checkbox" class="size-4"> В наличии</label>
      <button class="primary">Найти</button>
    </fieldset>
  </form>
  <Feedback :busy="busy" :error="error" />
  <section v-if="result && !busy && !error">
    <p class="mb-4 text-sm text-stone-600">Найдено товаров · {{ result.total }}</p>
    <p v-if="!result.items.length" class="panel">Товаров по этому запросу пока нет.</p>
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink v-for="product in result.items" :key="product.id" :to="'/product/' + product.id" class="group rounded-2xl border border-stone-300 bg-white p-3">
        <Photo :product="product" />
        <div class="p-3"><small>{{ categoryList.find(c => c.id === product.category_id)?.name }}</small>
          <h2 class="my-1 group-hover:underline">{{ product.name }}</h2>
          <div class="mt-4 flex justify-between"><strong>{{ money(product.price) }}</strong><span class="text-sm">{{ product.stock ? 'В наличии' : 'Распродано' }}</span></div>
        </div>
      </RouterLink>
    </div>
    <div v-if="result.total > result.page_size" class="mt-6 flex items-center justify-center gap-4">
      <button class="secondary" :disabled="result.page <= 1" @click="load(result.page - 1)">Назад</button>
      {{ result.page }} / {{ Math.ceil(result.total / result.page_size) }}
      <button class="secondary" :disabled="result.page * result.page_size >= result.total" @click="load(result.page + 1)">Далее</button>
    </div>
  </section>
</template>
