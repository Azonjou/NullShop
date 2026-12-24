<script setup>
import { ref, useId } from 'vue'

defineProps({ label: String, fresh: Boolean })
const password = defineModel()
const visible = ref(false)
const id = useId()
</script>

<template>
  <div>
    <label :for="id" class="mb-2">{{ label }}</label>
    <div class="relative">
      <input
        :id="id"
        v-model="password"
        style="padding-right: 6rem"
        :type="visible ? 'text' : 'password'"
        :autocomplete="fresh ? 'new-password' : 'current-password'"
        :minlength="fresh ? 8 : undefined"
        required
      />
      <button
        type="button"
        class="absolute inset-y-0 right-3 cursor-pointer text-sm font-semibold text-blue-700"
        @click="visible = !visible"
      >
        {{ visible ? 'Скрыть' : 'Показать' }}
      </button>
    </div>
  </div>
</template>
