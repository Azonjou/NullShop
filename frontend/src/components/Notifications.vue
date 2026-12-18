<script setup>
import { useNotices } from '../stores/notices'
const notices = useNotices()
</script>
<template>
  <div class="fixed z-40 bottom-4 left-4 grid gap-2 max-w-[85vw]" aria-live="polite">
    <div v-for="item in notices.list" :key="item.id" class="flex items-center gap-3 bg-slate-900 rounded-xl text-white p-4 shadow-lg">
      <div>{{ item.text }} <RouterLink v-if="item.cart" class="underline" to="/cart" @click="notices.close(item.id)">Перейти в корзину</RouterLink></div>
      <button class="cursor-pointer px-2 text-xl" aria-label="Закрыть" @click="notices.close(item.id)">×</button>
    </div>
  </div>
</template>
