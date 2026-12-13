<script setup>
import { onMounted, ref } from 'vue'
import { products, reviews } from '../api/shop'
import { useSessionStore } from '../stores/session'
import { useAction } from '../useAction'
import Feedback from './Feedback.vue'
const props = defineProps({ id: { type: Number, required: true } })
const result = ref()
const auth = useSessionStore()
const emit = defineEmits(['changed'])
const grade = ref(5)
const comment = ref('')
const notice = ref('')
const { run, busy, error } = useAction()
async function fetchPage(page) {
  result.value = (await products.reviews(props.id, page)).data
}
function load(page = 1) {
  return run(() => fetchPage(page))
}
function publish() {
  return run(async () => {
    notice.value = ''
    await reviews.create({ product_id: props.id, grade: grade.value, comment: comment.value.trim() || null })
    comment.value = ''
    notice.value = 'Отзыв опубликован.'
    emit('changed')
    await fetchPage(Math.ceil(((result.value?.total || 0) + 1) / 10))
  })
}
function remove(id) {
  if (!window.confirm('Удалить ваш отзыв?')) return
  return run(async () => {
    await reviews.remove(id)
    notice.value = 'Отзыв удалён.'
    emit('changed')
    await fetchPage(1)
  })
}
onMounted(() => load())
</script>
<template>
  <section class="panel mt-6">
    <h2>Отзывы <small v-if="result">({{ result.total }})</small></h2>
    <form v-if="auth.profile?.role === 'buyer' && !result?.items.some(r => r.user_id === auth.profile.id)" class="mt-4 grid max-w-lg gap-3" @submit.prevent="publish">
      <label>Ваша оценка<select v-model.number="grade"><option v-for="n in 5" :key="n" :value="n">{{ n }}</option></select></label>
      <label>Комментарий<textarea v-model="comment" maxlength="500" rows="3"></textarea></label>
      <button class="primary" :disabled="busy">Опубликовать отзыв</button>
    </form>
    <p v-if="notice" role="status" class="mt-3">{{ notice }}</p>
    <Feedback :busy="busy" :error="error" />
    <button v-if="error" class="secondary" @click="load()">Повторить</button>
    <p v-if="result?.total === 0" class="mt-3 text-stone-600">Отзывов пока нет.</p>
    <article v-for="review in result?.items" :key="review.id" class="mt-4 border-t border-stone-200 pt-4">
      <strong>★ {{ review.grade }} / 5</strong>
      <time class="ml-3 text-sm text-stone-600">{{ new Date(review.comment_date).toLocaleDateString('ru-RU') }}</time>
      <p class="mt-2 whitespace-pre-line">{{ review.comment }}</p>
      <button v-if="auth.profile?.role === 'buyer' && auth.profile.id === review.user_id" class="secondary mt-2" :disabled="busy" @click="remove(review.id)">Удалить отзыв</button>
    </article>
    <div v-if="result && result.total > result.page_size" class="mt-4 flex gap-2">
      <button class="secondary" :disabled="busy || result.page === 1" @click="load(result.page - 1)">Назад</button>
      <button class="secondary" :disabled="busy || result.page * result.page_size >= result.total" @click="load(result.page + 1)">Далее</button>
    </div>
  </section>
</template>
