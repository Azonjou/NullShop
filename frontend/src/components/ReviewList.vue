<script setup>
import ConfirmModal from './ConfirmModal.vue'

const modal = ref()
const target = ref('')
import { onMounted, ref } from 'vue'
import { products, reviews } from '../api/shop'
import { useSessionStore } from '../stores/session'
import { useAction } from '../useAction'
import Feedback from './Feedback.vue'

const props = defineProps({ id: { type: Number, required: true } })
const result = ref()
const auth = useSessionStore()
const emit = defineEmits(['changed'])
import { useNotices } from '../stores/notices'

const notices = useNotices()
const hover = ref(0)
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
    notices.show('Отзыв опубликован.')
    emit('changed')
    await fetchPage(Math.ceil(((result.value?.total || 0) + 1) / 10))
  })
}

function confirmRemove(id) {
  target.value = 'Ваш отзыв № ' + id
  modal.value.open(id)
}

function remove(id) {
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
    <h2>
      Отзывы
      <small v-if="result">({{ result.total }})</small>
    </h2>
    <form
      v-if="auth.profile?.role === 'buyer' && !result?.items.some(r => r.user_id === auth.profile.id)"
      class="mt-4 grid max-w-lg gap-3"
      @submit.prevent="publish"
    >
      <fieldset>
        <legend class="text-sm font-semibold">Ваша оценка</legend>
        <div class="flex w-fit" @mouseleave="hover = 0">
          <label v-for="n in 5" :key="n" class="cursor-pointer relative" @mouseenter="hover = n">
            <input
              v-model="grade"
              class="absolute inset-0 w-full h-full opacity-0 cursor-pointer peer"
              type="radio"
              name="grade"
              :value="n"
              :aria-label="n + ' из 5'"
              @change="hover = 0"
            />
            <span
              aria-hidden="true"
              class="text-4xl px-1 peer-focus-visible:outline"
              :class="n <= (hover || grade) ? 'text-amber-500' : 'text-slate-300'"
            >
              ★
            </span>
          </label>
        </div>
      </fieldset>
      <label>
        Комментарий
        <textarea v-model="comment" maxlength="500" rows="3"></textarea>
        <span class="text-right font-normal text-slate-500">{{ comment.length }}/500</span>
      </label>
      <button class="primary" :disabled="busy">Опубликовать отзыв</button>
    </form>
    <p v-if="notice" role="status" class="mt-3">{{ notice }}</p>
    <Feedback :busy="busy" :error="error" />
    <button v-if="error" class="secondary" @click="load()">Повторить</button>
    <p v-if="result?.total === 0" class="mt-3 text-stone-600">Отзывов пока нет.</p>
    <article v-for="review in result?.items" :key="review.id" class="mt-4 border-t border-stone-200 pt-4">
      <strong>★ {{ review.grade }} / 5</strong>
      <time class="ml-3 text-sm text-stone-600">
        {{ new Date(review.comment_date).toLocaleDateString('ru-RU') }}
      </time>
      <p class="mt-2 whitespace-pre-line">{{ review.comment }}</p>
      <button
        v-if="auth.profile?.role === 'buyer' && auth.profile.id === review.user_id"
        class="secondary mt-2"
        :disabled="busy"
        @click="confirmRemove(review.id)"
      >
        Удалить отзыв
      </button>
    </article>
    <div v-if="result && result.total > result.page_size" class="mt-4 flex gap-2">
      <button class="secondary" :disabled="busy || result.page === 1" @click="load(result.page - 1)">Назад</button>
      <button
        class="secondary"
        :disabled="busy || result.page * result.page_size >= result.total"
        @click="load(result.page + 1)"
      >
        Далее
      </button>
    </div>
    <ConfirmModal ref="modal" title="Удалить отзыв?" :description="target" @confirm="remove" />
  </section>
</template>
