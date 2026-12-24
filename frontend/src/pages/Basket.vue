<script setup>
import { onMounted, ref } from 'vue'
import { session } from '../api/client'
import ConfirmModal from '../components/ConfirmModal.vue'
import Photo from '../components/Photo.vue'
import { useBasketStore } from '../stores/basket'
import { storeToRefs } from 'pinia'
import { money } from '../useAction'
import Feedback from '../components/Feedback.vue'

const store = useBasketStore()
const { basket, busy, error } = storeToRefs(store)
const order = ref()
const modal = ref()
const copyMessage = ref('')

async function copy() {
  copyMessage.value = ''
  try {
    await navigator.clipboard.writeText(String(order.value.id))
    copyMessage.value = 'Номер скопирован'
  } catch {
    copyMessage.value = 'Выделите номер и скопируйте вручную.'
  }
}

async function checkout() {
  order.value = await store.checkout()
}

onMounted(() => store.load())
</script>

<template>
  <h1 class="mb-8">Корзина</h1>
  <Feedback :busy="busy" :error="error" />
  <button v-if="error" class="secondary mb-4" @click="store.load">Обновить корзину</button>
  <div v-if="store.unavailable.length" class="panel mb-4">
    <p>Эти товары недоступны и остались в гостевой корзине — № {{ store.unavailable.join(', ') }}.</p>
    <button class="secondary mt-2" :disabled="busy" @click="store.discardUnavailable">Убрать недоступные</button>
  </div>
  <section v-if="order" class="panel">
    <h2>
      Заказ №
      <span class="select-all">{{ order.id }}</span>
      оформлен
    </h2>
    <button class="secondary mt-4" @click="copy">Скопировать номер</button>
    <p role="status">{{ copyMessage }}</p>
    <p class="my-4">Сумма заказа · {{ money(order.total_amount) }}</p>
    <RouterLink class="primary" to="/">Продолжить покупки</RouterLink>
  </section>
  <template v-else-if="basket">
    <section v-if="basket.items.length" class="grid items-start gap-5 md:grid-cols-[2fr_1fr]">
      <div class="panel divide-y divide-stone-200">
        <article
          v-for="item in basket.items"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-4 py-4"
        >
          <RouterLink class="w-24" :to="'/product/' + item.product.id">
            <Photo :product="item.product" />
          </RouterLink>
          <div class="flex-1 min-w-32 break-words">
            <RouterLink class="font-bold hover:underline" :to="'/product/' + item.product.id">
              {{ item.product.name }}
            </RouterLink>
            <p>{{ money(item.product.price) }} × {{ item.quantity }}</p>
            <strong>{{ money(item.product.price * item.quantity) }}</strong>
            <p v-if="item.quantity > item.product.stock" class="text-red-700">
              Доступно {{ item.product.stock }} шт.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              class="secondary"
              :disabled="busy || !!error || item.quantity <= 1"
              @click="store.change(item.product, item.quantity - 1)"
            >
              −1
            </button>
            <button
              class="secondary"
              :disabled="busy || !!error || item.quantity >= item.product.stock"
              @click="store.change(item.product, item.quantity + 1)"
            >
              +1
            </button>
            <button class="secondary" :disabled="busy || !!error" @click="store.change(item.product, 0)">
              Убрать
            </button>
          </div>
        </article>
      </div>
      <aside class="panel grid gap-4">
        <h2>Итого</h2>
        <p>Товаров · {{ basket.total_quantity }}</p>
        <strong class="text-3xl">{{ money(basket.total_price) }}</strong>
        <RouterLink v-if="!session" class="primary" to="/account?next=cart">Войти для оформления</RouterLink>
        <button
          v-else
          class="primary"
          :disabled="busy || !!error || basket.items.some(i => i.quantity > i.product.stock)"
          @click="checkout"
        >
          Оформить заказ
        </button>
        <button class="secondary" :disabled="busy || !!error" @click="modal.open()">Очистить корзину</button>
        <ConfirmModal
          ref="modal"
          title="Очистить корзину?"
          :description="'Будут удалены все товары (' + basket.total_quantity + ' шт.).'"
          confirm="Очистить"
          @confirm="store.change()"
        />
      </aside>
    </section>
    <section v-else class="panel">
      <h2>Корзина пуста</h2>
      <RouterLink class="primary mt-5" to="/">Перейти в каталог</RouterLink>
    </section>
  </template>
</template>
