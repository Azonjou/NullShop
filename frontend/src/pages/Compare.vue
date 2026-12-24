<script setup>
import { ref, onMounted } from 'vue'
import { useCompare } from '../stores/compare'
import { categories } from '../api/shop'
import { money } from '../useAction'
import Photo from '../components/Photo.vue'

const compare = useCompare()
const names = ref({})

onMounted(async () => {
  try {
    const { data } = await categories.list()
    names.value = Object.fromEntries(data.map(c => [c.id, c.name]))
  } catch {
    /* Показываем номер категории. */
  }
})

const rows = {
  Категория: p => names.value[p.category_id] || '№ ' + p.category_id,
  Цена: p => money(p.price),
  Рейтинг: p => (p.rating ? '★ ' + p.rating.toLocaleString('ru-RU') : 'Нет оценок'),
  Остаток: p => p.stock + ' шт.',
}
</script>

<template>
  <div class="catalog-heading">
    <h1>Сравнение товаров</h1>
    <button v-if="compare.items.length" class="secondary" @click="compare.$reset()">Очистить список</button>
  </div>
  <div v-if="compare.items.length" class="panel overflow-x-auto" tabindex="0">
    <table class="comparison" :style="{ '--products': compare.items.length }">
      <thead>
        <tr>
          <th>Товар</th>
          <th v-for="p in compare.items" :key="p.id">
            <RouterLink class="back" :to="'/product/' + p.id">
              <Photo :product="p" />
              {{ p.name }}
            </RouterLink>
            <button class="secondary block" @click="compare.toggle(p)">Убрать</button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(format, label) in rows" :key="label">
          <th>{{ label }}</th>
          <td v-for="p in compare.items" :key="p.id">{{ format(p) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else>Выберите до четырёх товаров в каталоге.</p>
  <RouterLink class="back mt-5" to="/">В каталог</RouterLink>
</template>
