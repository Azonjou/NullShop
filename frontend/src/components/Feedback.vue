<script setup>
defineProps({
  busy: { type: Boolean, required: true },
  error: { type: String, required: true },
})
</script>

<template>
  <p v-if="busy" role="status" class="my-4 flex items-center gap-2 text-sm">
    <span class="size-4 animate-spin rounded-full border-2 border-stone-300 border-t-green-800"></span>
    Загрузка…
  </p>
  <p v-else-if="error" role="alert" class="my-4 whitespace-pre-line rounded-lg bg-red-50 p-4 text-red-900">
    {{ error }}
  </p>
</template>
