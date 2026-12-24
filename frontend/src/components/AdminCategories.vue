<script setup>
import ConfirmModal from './ConfirmModal.vue'

const modal = ref()
const target = ref('')
import { ref, onMounted } from 'vue'
import { categories } from '../api/shop'
import { useAction } from '../useAction'
import Feedback from './Feedback.vue'

const list = ref([])
const selected = ref(null)
const { run, busy, error } = useAction()

async function load() {
  list.value = (await categories.list()).data
}

function edit(item = {}) {
  selected.value = { id: item.id, name: item.name || '', parent_id: item.parent_id ?? null }
}

function validParent(id) {
  const seen = new Set([selected.value.id])
  while (id != null) {
    if (seen.has(id)) {
      return false
    }
    seen.add(id)
    id = list.value.find(item => item.id === id)?.parent_id
  }
  return true
}

function save() {
  return run(async () => {
    const { id, ...body } = selected.value
    if (id) {
      await categories.update(id, body)
    } else {
      await categories.create(body)
    }
    selected.value = null
    await load()
  })
}

function confirmRemove(item) {
  target.value = item.name
  modal.value.open(item)
}

function remove(item) {
  return run(async () => {
    await categories.remove(item.id)
    selected.value = null
    await load()
  })
}

onMounted(() => run(load))
</script>

<template>
  <section class="panel mt-5">
    <h2>Категории</h2>
    <Feedback :busy="busy" :error="error" />
    <button v-if="error" class="secondary" @click="run(load)">Обновить список</button>
    <fieldset :disabled="busy" class="mt-4 grid gap-3">
      <button v-if="!selected" class="primary justify-self-start" @click="edit()">Добавить категорию</button>
      <form v-else class="grid gap-3" @submit.prevent="save">
        <label>
          Название
          <input v-model.trim="selected.name" minlength="3" maxlength="50" required />
        </label>
        <label>
          Родительская категория
          <select v-model="selected.parent_id">
            <option :value="null">Без родителя</option>
            <option v-for="c in list.filter(c => validParent(c.id))" :key="c.id" :value="c.id">
              {{ c.name }}
            </option>
          </select>
        </label>
        <div class="flex gap-2">
          <button class="primary">Сохранить</button>
          <button type="button" class="secondary" @click="selected = null">Отмена</button>
        </div>
      </form>
      <div v-for="c in list" :key="c.id" class="flex flex-wrap items-center gap-2 border-t pt-3">
        <span class="mr-auto">{{ c.name }}</span>
        <button class="secondary" @click="edit(c)">Изменить</button>
        <button class="secondary" @click="confirmRemove(c)">Удалить</button>
      </div>
    </fieldset>
    <ConfirmModal ref="modal" title="Удалить категорию?" :description="target" @confirm="remove" />
  </section>
</template>
