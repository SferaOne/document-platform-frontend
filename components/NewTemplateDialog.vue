<script setup>
import { templateFormats } from '../lib/text-formats.mjs'

const props = defineProps({
  open: Boolean,
  busy: Boolean,
  error: String
})
const emit = defineEmits(['close', 'create'])
const dialog = ref(null)
const name = ref('')
const code = ref('')
const format = ref('json')
const useFile = ref(false)
const file = ref(null)
const fileError = ref('')

watch(() => props.open, open => {
  if (open) {
    name.value = ''
    code.value = ''
    format.value = 'json'
    useFile.value = false
    file.value = null
    fileError.value = ''
    dialog.value.showModal()
  } else dialog.value.close()
}, {flush: 'post'})

function close() {
  if (!props.busy) emit('close')
}
function selectFile(event) {
  file.value = event.target.files[0] || null
  fileError.value = file.value?.size > 10 * 1024 * 1024 ? 'Максимальный размер файла — 10 МБ.' : ''
}
function submit() {
  if (props.busy || !name.value.trim() || (useFile.value && (fileError.value || !file.value))) return
  emit('create', {name: name.value.trim(), code: code.value, format: format.value, file: useFile.value ? file.value : null})
}
</script>

<template>
  <dialog ref="dialog" class="template-dialog" aria-labelledby="create-template-title" @cancel.prevent="close">
    <form @submit.prevent="submit">
      <header>
        <h2 id="create-template-title">Создать шаблон</h2>
        <button type="button" class="mini" aria-label="Закрыть" :disabled="busy" @click="close">✕</button>
      </header>
      <fieldset :disabled="busy">
        <label>Название
          <input v-model="name" required autofocus maxlength="255">
        </label>
        <label>Код
          <input v-model="code" required maxlength="120" pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{0,119}" aria-describedby="template-code-help">
          <small id="template-code-help">Латинские буквы и цифры, точка, дефис или подчёркивание</small>
        </label>
        <label>Формат шаблона
          <select v-model="format">
            <option v-for="item in templateFormats" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <label class="template-dialog-source">
          <input v-model="useFile" type="checkbox" @change="file=null;fileError=''">
          Создать из файла
        </label>
        <label v-if="useFile">Документ или экспорт шаблона
          <input type="file" required accept=".docx,.xlsx,.pdf,.json,.pmd,.typ,.typst" @change="selectFile">
          <small>DOCX, XLSX, PDF с текстовым слоем, JSON, PMD или Typst до 10 МБ</small>
        </label>
      </fieldset>
      <p v-if="fileError || error" role="alert" class="error">{{ fileError || error }}</p>
      <footer>
        <button type="button" class="btn" :disabled="busy" @click="close">Отмена</button>
        <button type="submit" class="btn primary" :disabled="busy || !name.trim() || Boolean(fileError)">
          {{ busy ? 'Создаётся…' : 'Создать черновик' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.template-dialog {
  width: min(460px, calc(100vw - 32px));
  border: 1px solid #d1d1d1;
  border-radius: 8px;
  padding: 20px;
  color: #242424;
  box-shadow: 0 12px 32px #0003;
}
.template-dialog::backdrop { background: #192b4360; }
.template-dialog form, .template-dialog fieldset { display: grid; gap: 14px; }
.template-dialog fieldset { padding: 0; margin: 0; border: 0; min-width: 0; }
.template-dialog header, .template-dialog footer { display: flex; align-items: center; gap: 8px; }
.template-dialog header { justify-content: space-between; }
.template-dialog footer { justify-content: flex-end; }
.template-dialog h2 { font-size: 19px; margin: 0; }
.template-dialog label { display: grid; gap: 5px; font-size: 13px; font-weight: 600; }
.template-dialog small { font-weight: 400; color: #616161; }
.template-dialog input:not([type=checkbox]), .template-dialog select {
  max-width: 100%;
  border: 1px solid #c8c8c8;
  border-radius: 4px;
  min-height: 34px;
  padding: 5px 8px;
  background: #fff;
}
.template-dialog .template-dialog-source { display: flex; align-items: center; gap: 8px; }
.template-dialog p { margin: 0; overflow-wrap: anywhere; }
</style>
