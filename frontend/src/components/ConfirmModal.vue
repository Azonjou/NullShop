<script setup>
import { ref, useId } from 'vue'

defineProps({ title: String, description: String, confirm: { default: 'Удалить' }, cancel: { default: 'Отмена' } })
const emit = defineEmits(['confirm', 'cancel'])
const dialog = ref()
const id = useId()
let target

function open(item) {
  target = item
  dialog.value.showModal()
}

function cancelDialog() {
  dialog.value.close()
  emit('cancel')
}

function accept() {
  dialog.value.close()
  emit('confirm', target)
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    class="panel m-auto w-96 max-w-[92vw] backdrop:bg-slate-950/45"
    :aria-labelledby="id"
    @cancel="emit('cancel')"
  >
    <h2 :id="id">{{ title }}</h2>
    <p class="my-5 text-slate-600 break-words">{{ description }}</p>
    <div class="flex justify-end gap-3">
      <button type="button" class="secondary" autofocus @click="cancelDialog">{{ cancel }}</button>
      <button type="button" class="primary" style="background: #bd2438" @click="accept">{{ confirm }}</button>
    </div>
  </dialog>
</template>
