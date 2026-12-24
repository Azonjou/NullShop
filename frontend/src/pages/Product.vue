<script setup>
import { computed, onMounted, ref } from 'vue'
import { products } from '../api/shop'
import { useRoute } from 'vue-router'
import { remember } from '../history'
import CompareButton from '../components/CompareButton.vue'

const route = useRoute()
import { useBasketStore } from '../stores/basket'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Photo from '../components/Photo.vue'
import ReviewList from '../components/ReviewList.vue'

const props = defineProps({ id: { type: Number, required: true } })
const product = ref()
const basketStore = useBasketStore()
const quantityInCart = computed(
  () => basketStore.basket?.items.find(item => item.product.id === props.id)?.quantity || 0,
)
// ненада смотреть наши файлы дядя :O
const { busy, error, run } = useAction()

function load() {
  return run(async () => {
    product.value = (await products.get(props.id)).data
    remember('recent', props.id)
  })
}

onMounted(load)
</script>

<template>
  <RouterLink class="back" :to="{ path: '/', query: route.query }">← Каталог</RouterLink>
  <Feedback :busy="busy" :error="error" />
  <button v-if="error && !product" class="secondary" @click="load">Повторить</button>
  <template v-if="product">
    <article class="panel grid items-start gap-8 md:grid-cols-2">
      <Photo :product="product" />
      <div class="grid gap-5">
        <h1 class="text-4xl">{{ product.name }}</h1>
        <p>★ {{ product.rating.toLocaleString('ru-RU') }} · Остаток {{ product.stock }} шт.</p>
        <p v-if="product.description" class="whitespace-pre-line">{{ product.description }}</p>
        <strong class="text-3xl">{{ money(product.price) }}</strong>
        <CompareButton :product="product" />
        <button
          class="primary"
          :disabled="busy || basketStore.busy || !!basketStore.error || quantityInCart >= product.stock"
          @click="basketStore.change(product, quantityInCart + 1, true)"
        >
          {{
            !product.stock
              ? 'Распродано'
              : quantityInCart >= product.stock
                ? 'Весь остаток в корзине'
                : 'Добавить в корзину'
          }}
        </button>
        <RouterLink v-if="basketStore.error" to="/cart" class="back">Обновить корзину</RouterLink>
      </div>
    </article>
    <ReviewList :id="id" @changed="load" />
  </template>
</template>
