<script setup>
import { computed } from 'vue'
import { useCompare } from '../stores/compare'

const props = defineProps({ product: Object })
const compare = useCompare()
const selected = computed(() => compare.items.some(item => item.id === props.product.id))
const limit = computed(() => !selected.value && compare.items.length >= 4)
</script>

<template>
  <button class="secondary" :aria-pressed="selected" :disabled="limit" @click="compare.toggle(product)">
    {{ selected ? '✓ В сравнении' : limit ? 'До 4 товаров' : 'Сравнить' }}
  </button>
</template>
