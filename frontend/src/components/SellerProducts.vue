<script setup>
import ConfirmModal from './ConfirmModal.vue'

const modal = ref()
const target = ref('')
import { onMounted, ref, watch } from 'vue'
import { categories, products } from '../api/shop'
import { useSessionStore } from '../stores/session'
import { money, useAction } from '../useAction'
import Feedback from './Feedback.vue'

const auth = useSessionStore()
const { busy, error, run } = useAction()
const categoryList = ref([])
const result = ref()
const editing = ref(null)
const image = ref(null)
const notice = ref('')
const preview = ref('')
const imageError = ref('')

watch(image, (file, _, cleanup) => {
  preview.value = file ? URL.createObjectURL(file) : ''
  const url = preview.value
  if (url) {
    cleanup(() => URL.revokeObjectURL(url))
  }
})

function clearSelection(input) {
  input.value = ''
  choose(input)
}

function choose(input) {
  const file = input.files[0]
  image.value = null
  imageError.value = ''
  if (!file) {
    return
  }
  if (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    input.value = ''
    imageError.value = 'Выберите JPEG, PNG или WebP до 2 МБ.'
  } else {
    image.value = file
  }
}

function reset() {
  image.value = null
  imageError.value = ''
  editing.value = null
}

function edit(item = {}) {
  reset()
  editing.value = {
    id: item.id,
    name: item.name || '',
    description: item.description || '',
    price: item.price ?? '',
    stock: item.stock ?? 0,
    category_id: item.category_id ?? '',
  }
  image.value = null
}

async function load(page = 1) {
  const [list, options] = await Promise.all([
    products.list({ seller_id: auth.profile.id, page, page_size: 10 }),
    categories.list(),
  ])
  result.value = list.data
  categoryList.value = options.data
}

function save() {
  return run(async () => {
    const { id, ...body } = editing.value
    if (image.value?.size > 2 * 1024 * 1024) {
      throw new Error('Выберите изображение размером до 2 МБ.')
    }
    if (id) {
      await products.update(id, body)
    } else {
      await products.create(body, image.value)
    }
    reset()
    notice.value = 'Товар сохранён.'
    await load()
  })
}

function confirmRemove(item) {
  target.value = item.name
  modal.value.open(item)
}

function remove(item) {
  return run(async () => {
    await products.remove(item.id)
    reset()
    notice.value = 'Товар удалён.'
    await load()
  })
}

onMounted(() => run(load))
</script>

<template>
  <section class="panel mt-5">
    <h2>Мои товары</h2>
    <Feedback :busy="busy" :error="error" />
    <p v-if="notice" role="status">{{ notice }}</p>
    <button v-if="error" class="secondary" @click="run(load)">Обновить список</button>
    <fieldset :disabled="busy" class="mt-4 grid gap-3">
      <button v-if="!editing && result" class="primary justify-self-start" @click="edit()">Добавить товар</button>
      <form v-if="editing" class="grid gap-3" @submit.prevent="save">
        <label>
          Название
          <input v-model.trim="editing.name" required minlength="3" maxlength="100" />
        </label>
        <label>
          Описание
          <textarea v-model="editing.description" maxlength="500"></textarea>
        </label>
        <label>
          Категория
          <select v-model="editing.category_id" required>
            <option disabled value="">Выберите категорию</option>
            <option v-for="c in categoryList" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label>
          Цена, ₽
          <input v-model="editing.price" type="number" step="0.01" min="0.01" required />
        </label>
        <label>
          Остаток, шт.
          <input v-model="editing.stock" type="number" min="0" required />
        </label>
        <label v-if="!editing.id">
          Фото до 2 МБ
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="choose($event.target)"
            @cancel="clearSelection($event.target)"
          />
        </label>
        <p v-if="imageError" role="alert">{{ imageError }}</p>
        <img v-if="preview" :src="preview" alt="Предпросмотр" class="max-h-48 rounded-xl" />
        <div class="flex gap-2">
          <button class="primary">Сохранить</button>
          <button type="button" class="secondary" @click="reset">Отмена</button>
        </div>
      </form>
      <p v-if="result?.total === 0">У вас пока нет товаров.</p>
      <div v-for="item in result?.items" :key="item.id" class="flex flex-wrap items-center gap-2 border-t pt-3">
        <RouterLink class="mr-auto" :to="'/product/' + item.id">
          {{ item.name }} · {{ money(item.price) }}
        </RouterLink>
        <button class="secondary" @click="edit(item)">Изменить</button>
        <button class="secondary" @click="confirmRemove(item)">Удалить</button>
      </div>
      <div v-if="result && result.total > result.page_size" class="flex gap-2">
        <button class="secondary" :disabled="result.page <= 1" @click="run(() => load(result.page - 1))">
          Назад
        </button>
        <button
          class="secondary"
          :disabled="result.page * result.page_size >= result.total"
          @click="run(() => load(result.page + 1))"
        >
          Далее
        </button>
      </div>
    </fieldset>
    <ConfirmModal ref="modal" title="Удалить товар?" :description="target" @confirm="remove" />
  </section>
</template>
