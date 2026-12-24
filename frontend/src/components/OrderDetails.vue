<script setup>
import { money } from '../useAction'

defineProps({ order: Object })
const statuses = { pending: 'В обработке', completed: 'Завершён', cancelled: 'Отменён', shipped: 'Отправлен' }
</script>

<template>
  <article class="rounded-2xl border border-slate-200 p-4 grid gap-3">
    <div class="flex flex-wrap justify-between gap-2">
      <h2>Заказ № {{ order.id }}</h2>
      <span class="rounded-full bg-blue-50 text-blue-800 px-3 py-1 text-sm">
        {{ statuses[order.status] || order.status }}
      </span>
    </div>
    <time class="text-sm text-slate-500">{{ new Date(order.created_at).toLocaleString('ru-RU') }}</time>
    <div
      v-for="item in order.items"
      :key="item.id"
      class="border-t border-slate-200 pt-3 flex flex-wrap justify-between gap-2"
    >
      <div class="break-words min-w-0">
        {{ item.product?.name || 'Товар № ' + item.product_id }}
        <p class="text-sm text-slate-500">{{ money(item.unit_price) }} × {{ item.quantity }}</p>
      </div>
      <strong>{{ money(item.total_price) }}</strong>
    </div>
    <strong class="text-right text-lg">Итого {{ money(order.total_amount) }}</strong>
  </article>
</template>
