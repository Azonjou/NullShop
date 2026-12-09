<script setup>
import { onMounted, ref } from 'vue'
import { products } from '../api/shop'
import { useAction } from '../useAction'
import Feedback from './Feedback.vue'
const props = defineProps({ id: { type: Number, required: true } })
const result = ref()
const { run, busy, error } = useAction()
function load(page = 1) {
  return run(async () => { result.value = (await products.reviews(props.id, page)).data })
}
onMounted(() => load())
</script>
<template>
  <section class="panel mt-6">
    <h2>Отзывы <small v-if="result">({{ result.total }})</small></h2>
    <Feedback :busy="busy" :error="error" />
    <button v-if="error" class="secondary" @click="load()">Повторить</button>
    <p v-if="result?.total === 0" class="mt-3 text-stone-600">Отзывов пока нет.</p>
    <article v-for="review in result?.items" :key="review.id" class="mt-4 border-t border-stone-200 pt-4">
      <strong>★ {{ review.grade }} / 5</strong>
      <time class="ml-3 text-sm text-stone-600">{{ new Date(review.comment_date).toLocaleDateString('ru-RU') }}</time>
      <p class="mt-2 whitespace-pre-line">{{ review.comment }}</p>
    </article>
    <div v-if="result && result.total > result.page_size" class="mt-4 flex gap-2">
      <button class="secondary" :disabled="busy || result.page === 1" @click="load(result.page - 1)">Назад</button>
      <button class="secondary" :disabled="busy || result.page * result.page_size >= result.total" @click="load(result.page + 1)">Далее</button>
    </div>
  </section>
</template>
