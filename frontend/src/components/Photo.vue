<script setup>
import { computed, ref, watch } from 'vue'
import { baseURL } from '../api/client'

const props = defineProps({ product: { type: Object, required: true } })
const failed = ref(false)
const source = computed(
  () => props.product.image_url && new URL(props.product.image_url, new URL(baseURL, location.origin)).href,
)

watch(source, () => {
  failed.value = false
})
</script>

<template>
  <div class="grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-slate-100">
    <img
      v-if="source && !failed"
      :src="source"
      :alt="product.name"
      loading="lazy"
      class="size-full object-contain"
      @error="failed = true"
    />
    <span v-else aria-label="Без фотографии" class="text-6xl font-bold tracking-tighter text-slate-400">
      {{ product.name.slice(0, 1) }}
    </span>
  </div>
</template>
