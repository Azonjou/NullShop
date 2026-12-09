<script setup>
import { onMounted, ref } from 'vue'
import { cart } from '../api/shop'
import { useBasketStore } from '../stores/basket'
import { storeToRefs } from 'pinia'
import { money, useAction } from '../useAction'
import Feedback from '../components/Feedback.vue'
const store = useBasketStore()
const { basket } = storeToRefs(store)
const order = ref()
const { run, busy, error } = useAction()
const load = store.load
function clearBasket() {
  if (window.confirm('Удалить все товары из корзины?')) change(cart.clear)
}
function change(action) {
  return run(() => store.change(action))
}
function checkout() {
  return run(async () => {
    order.value = await store.checkout()
  })
}
onMounted(() => run(load))
</script>
<template>
  <h1 class="mb-8">Корзина</h1>
  <Feedback :busy="busy" :error="error" />
  <button v-if="error" class="secondary mb-4" @click="run(load)">Обновить корзину</button>
  <section v-if="order" class="panel">
    <h2>Заказ № {{ order.id }} оформлен</h2>
    <p class="my-4">Сумма заказа · {{ money(order.total_amount) }}</p>
    <RouterLink class="primary" to="/">Продолжить покупки</RouterLink>
  </section>
  <template v-else-if="basket">
    <section v-if="basket.items.length" class="grid items-start gap-5 md:grid-cols-[2fr_1fr]">
      <div class="panel divide-y divide-stone-200">
        <article v-for="item in basket.items" :key="item.id" class="flex flex-wrap items-center justify-between gap-4 py-4">
          <div><RouterLink class="font-bold hover:underline" :to="'/product/' + item.product.id">{{ item.product.name }}</RouterLink><p>{{ money(item.product.price) }} × {{ item.quantity }}</p></div>
          <div class="flex gap-2">
            <button class="secondary" :disabled="busy || item.quantity >= item.product.stock" @click="change(() => cart.increase(item.product.id))">+1</button>
            <button class="secondary" :disabled="busy" @click="change(() => cart.remove(item.product.id))">Убрать</button>
          </div>
        </article>
      </div>
      <aside class="panel grid gap-4"><h2>Итого</h2><p>Товаров · {{ basket.total_quantity }}</p>
        <strong class="text-3xl">{{ money(basket.total_price) }}</strong>
        <button class="primary" :disabled="busy" @click="checkout">Оформить заказ</button>
        <button class="secondary" :disabled="busy" @click="clearBasket">Очистить корзину</button>
      </aside>
    </section>
    <section v-else class="panel"><h2>Корзина пуста</h2><RouterLink class="primary mt-5" to="/">Перейти в каталог</RouterLink></section>
  </template>
</template>
