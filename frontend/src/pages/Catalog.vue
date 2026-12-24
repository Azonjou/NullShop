<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { categories, products } from '../api/shop'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Photo from '../components/Photo.vue'
import CompareButton from '../components/CompareButton.vue'
import { read } from '../history'

const recent = ref([])

onMounted(async () => {
  const results = await Promise.allSettled(
    read('recent')
      .slice(0, 5)
      .map(id => products.get(id)),
  )
  recent.value = results.filter(r => r.status === 'fulfilled').map(r => r.value.data)
})

const route = useRoute()
const router = useRouter()
const { busy, error, run } = useAction()
const categoryList = ref([])
const result = ref()

const category = Number(route.query.category_id) || undefined
const stock = route.query.in_stock === 'true'
const minPrice = ref(route.query.min_price || '')
const maxPrice = ref(route.query.max_price || '')
const hasFilters = Boolean(category || stock || route.query.min_price || route.query.max_price)
const filtersOpen = ref(hasFilters)
const search = typeof route.query.search === 'string' ? route.query.search.trim() : ''
const page = Math.max(1, parseInt(route.query.page, 10) || 1)

function update(params) {
  router.push({ path: '/', query: { ...route.query, page: undefined, ...params } })
}

function load() {
  return run(async () => {
    const [pageData, categoryData] = await Promise.all([
      products.list({
        search: search || undefined,
        category_id: category,
        min_price: route.query.min_price,
        max_price: route.query.max_price,
        in_stock: stock || undefined,
        page,
        page_size: 12,
      }),
      categories.list(),
    ])
    result.value = pageData.data
    categoryList.value = categoryData.data
  })
}

onMounted(load)
</script>

<template>
  <div class="catalog-heading">
    <h1>{{ search ? 'Поиск по запросу «' + search + '»' : 'Каталог товаров' }}</h1>
    <span v-if="result">Найдено товаров · {{ result.total }}</span>
  </div>
  <div class="catalog-layout">
    <aside class="filters" aria-label="Фильтры каталога">
      <h2 class="filters-heading">Фильтры</h2>
      <button
        class="filters-toggle"
        type="button"
        aria-controls="catalog-filters"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        Фильтры
        <span aria-hidden="true">{{ filtersOpen ? '−' : '+' }}</span>
      </button>
      <div id="catalog-filters" class="filter-fields" :class="{ 'is-open': filtersOpen }">
        <label>
          Категория
          <select :value="category || ''" @change="update({ category_id: $event.target.value || undefined })">
            <option value="">Все категории</option>
            <option v-for="c in categoryList" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <form
          class="grid gap-3"
          @submit.prevent="
            update({
              min_price: minPrice === '' ? undefined : minPrice,
              max_price: maxPrice === '' ? undefined : maxPrice,
            })
          "
        >
          <fieldset>
            <legend class="mb-2 text-sm font-semibold">Цена, ₽</legend>
            <div class="grid grid-cols-2 gap-2">
              <label>
                <span class="sr-only">Цена от, ₽</span>
                <input
                  placeholder="От"
                  v-model="minPrice"
                  type="number"
                  min="0"
                  :max="maxPrice === '' ? undefined : maxPrice"
                  step="0.01"
                />
              </label>
              <label>
                <span class="sr-only">Цена до, ₽</span>
                <input placeholder="До" v-model="maxPrice" type="number" :min="minPrice || 0" step="0.01" />
              </label>
            </div>
          </fieldset>
          <button class="secondary">Применить цену</button>
        </form>
        <label class="stock-filter">
          <input
            type="checkbox"
            :checked="stock"
            @change="update({ in_stock: $event.target.checked ? 'true' : undefined })"
          />
          В наличии
        </label>
        <RouterLink
          v-if="hasFilters"
          class="text-sm font-semibold text-blue-700"
          :to="{ path: '/', query: { search: search || undefined } }"
        >
          Сбросить фильтры
        </RouterLink>
      </div>
    </aside>
    <div class="min-w-0">
      <template v-if="busy">
        <p role="status" class="sr-only">Загрузка товаров…</p>
        <div class="product-grid" aria-hidden="true">
          <div class="product-card grid gap-3 motion-safe:animate-pulse" v-for="n in 12" :key="n">
            <div class="aspect-[4/3] rounded-xl bg-slate-100"></div>
            <div class="h-6 w-2/3 rounded bg-slate-200"></div>
            <div class="h-20 rounded bg-slate-100"></div>
            <div class="h-11 rounded-xl bg-slate-100"></div>
          </div>
        </div>
      </template>
      <Feedback :busy="false" :error="error" />
      <button v-if="error" class="secondary" @click="load">Повторить</button>
      <section v-if="result && !busy && !error">
        <p v-if="!result.items.length" class="panel">
          Товаров по этому запросу пока нет.
          <RouterLink class="back" to="/">Весь каталог</RouterLink>
        </p>
        <div class="product-grid">
          <article v-for="product in result.items" :key="product.id" class="product-card flex flex-col gap-2">
            <RouterLink class="grow" :to="{ path: '/product/' + product.id, query: route.query }">
              <Photo :product="product" />
              <div class="card-info">
                <strong>{{ money(product.price) }}</strong>
                <small>{{ categoryList.find(c => c.id === product.category_id)?.name }}</small>
                <h2>{{ product.name }}</h2>
                <span class="text-sm">
                  {{ product.rating ? '★ ' + product.rating.toLocaleString('ru-RU') : 'Нет оценок' }}
                </span>
                <span class="availability" :class="{ available: product.stock > 0 }">
                  {{
                    product.stock
                      ? product.stock < 5
                        ? 'Осталось ' + product.stock + ' шт.'
                        : 'В наличии'
                      : 'Распродано'
                  }}
                </span>
              </div>
            </RouterLink>
            <CompareButton :product="product" />
          </article>
        </div>
        <div v-if="result.total > result.page_size" class="mt-6 flex items-center justify-center gap-4">
          <button class="secondary" :disabled="page <= 1" @click="update({ page: page - 1 })">Назад</button>
          {{ page }} / {{ Math.ceil(result.total / result.page_size) }}
          <button
            class="secondary"
            :disabled="page * result.page_size >= result.total"
            @click="update({ page: page + 1 })"
          >
            Далее
          </button>
        </div>
      </section>
    </div>
  </div>
  <section v-if="recent.length" class="recent-products" aria-labelledby="recent-title">
    <h2 id="recent-title">Недавно просмотренные</h2>
    <div class="recent-list">
      <RouterLink
        v-for="item in recent"
        :key="item.id"
        class="product-card recent-card"
        :to="{ path: '/product/' + item.id, query: route.query }"
      >
        <Photo :product="item" />
        <strong>{{ money(item.price) }}</strong>
        <span>{{ item.name }}</span>
      </RouterLink>
    </div>
  </section>
</template>
