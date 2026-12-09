<script setup>
import { computed, onMounted, ref } from 'vue'
import { products, cart } from '../api/shop'
import { session } from '../api/client'
import { useBasketStore } from '../stores/basket'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
import Photo from '../components/Photo.vue'
import ReviewList from '../components/ReviewList.vue'
const props = defineProps({ id: { type: Number, required: true } })
const product = ref()
const basketStore = useBasketStore()
const quantityInCart = computed(() => basketStore.basket?.items.find(item => item.product.id === props.id)?.quantity || 0)
const added = ref(false)
const { busy, error, run } = useAction()
function load() { return run(async () => { product.value = (await products.get(props.id)).data }) }
function add() {
  return run(async () => {
    added.value = false
    await basketStore.change(async () => {
      await cart.add(props.id)
      added.value = true
    })
  })
}
onMounted(load)
</script>
<template>
  <RouterLink class="back" to="/">← Каталог</RouterLink>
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
        <button v-if="session" class="primary" :disabled="busy || quantityInCart >= product.stock" @click="add">{{ !product.stock ? 'Распродано' : quantityInCart >= product.stock ? 'Весь остаток в корзине' : 'Добавить в корзину' }}</button>
        <RouterLink v-else class="primary" :to="{ path: '/account', query: { product: id } }">Войти для покупки</RouterLink>
        <p v-if="added" role="status">Товар добавлен. <RouterLink class="underline" to="/cart">Перейти в корзину</RouterLink></p>
      </div>
    </article>
    <ReviewList :id="id" @changed="load" />
  </template>
</template>
