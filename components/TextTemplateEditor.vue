<script setup>
defineProps({
  source: { type: String, required: true },
  resolved: { type: String, default: null },
  format: { type: String, required: true },
  extension: { type: String, required: true },
  readOnly: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
  compact: { type: Boolean, default: false }
})
const emit = defineEmits(['update:source', 'update:resolved', 'resolve', 'download', 'open'])
const pane = ref('template')
const fileInput = ref(null)

function selectFile(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (file) emit('open', file)
}
</script>

<template>
  <div class="text-template-workspace" :class="{'compact-text-panes': compact}">
    <div v-if="compact" class="text-source-switch" role="group" aria-label="Редактируемый исходник">
      <button type="button" class="mini" :aria-pressed="pane==='template'" @click="pane='template'">Шаблон</button>
      <button type="button" class="mini" :aria-pressed="pane==='resolved'" @click="pane='resolved'">Готовый документ</button>
    </div>
    <section v-show="!compact || pane==='template'" class="text-template-pane">
      <label class="text-template-heading" for="template-source">Шаблон {{ format }} · Jinja2</label>
      <textarea id="template-source" class="code-input" spellcheck="false"
        :value="source" :readonly="readOnly" :disabled="busy"
        @input="emit('update:source', $event.target.value)" />
    </section>
    <section v-show="!compact || pane==='resolved'" class="text-template-pane">
      <div class="text-template-heading">
        <label for="resolved-source">Готовый документ</label>
        <button class="mini" :disabled="busy || !source.trim()" @click="emit('resolve')">{{ resolved === null ? 'Получить' : 'Получить заново' }}</button>
        <button class="mini" :disabled="busy" @click="fileInput.click()">Открыть файл</button>
        <button class="mini" :disabled="busy || !resolved" @click="emit('download')">Скачать</button>
        <input ref="fileInput" type="file" :accept="'.' + extension" hidden @change="selectFile" />
      </div>
      <textarea id="resolved-source" class="code-input" spellcheck="false"
        :value="resolved ?? ''" :readonly="resolved === null" :disabled="busy"
        aria-describedby="resolved-source-help"
        @input="emit('update:resolved', $event.target.value)" />
      <p id="resolved-source-help" class="muted small">Правки в этом поле используются при проверке, экспорте и скачивании. Шаблон сохраняется отдельно.</p>
    </section>
  </div>
</template>

<style scoped>
.text-template-workspace {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  padding: 1rem;
}
.text-template-pane {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: .5rem;
}
.text-template-heading {
  min-height: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  align-items: center;
}
.text-template-pane textarea {
  min-height: 23rem;
  height: 54vh;
  resize: vertical;
}
.text-template-pane p {
  margin: 0;
}
 .compact-text-panes { grid-template-columns: minmax(0, 1fr); gap:.5rem; }
.text-source-switch { display:flex; gap:4px; }
.text-source-switch [aria-pressed="true"] { background:#ebf3fc; color:#115ea3; }
@media (max-width: 930px) {
  .text-template-workspace { grid-template-columns: minmax(0, 1fr); }
}
</style>
