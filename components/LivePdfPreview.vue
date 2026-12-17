<script setup>
import { ApiError, templatesApi } from '../lib/api.mjs'

const props = defineProps({
  payload: { type: Object, required: true },
  resolved: { type: Object, default: null }
})
defineEmits(['close'])

const url = ref('')
const error = ref('')
const pending = ref(true)
const refresh = ref(0)
const mode = ref('')
const release = () => {
  if (url.value) URL.revokeObjectURL(url.value)
}

watch(
  [() => props.payload, () => props.resolved, refresh],
  ([payload, resolved, attempt], previous, onCleanup) => {
    pending.value = true
    error.value = ''
    const request = new AbortController()
    const manuallyRefreshed = attempt !== (previous?.[2] ?? attempt)
    const timeout = setTimeout(async () => {
      try {
        const document = resolved
          ? await templatesApi.exportSource(resolved, 'pdf', request.signal)
          : await templatesApi.preview(payload, {}, 'render/pdf', true, request.signal)
        if (request.signal.aborted) return
        const nextUrl = URL.createObjectURL(document)
        release()
        url.value = nextUrl
        mode.value = resolved ? 'Готовый документ' : 'Шаблон и данные'
      } catch (problem) {
        if (request.signal.aborted) return
        error.value = problem instanceof ApiError
          ? `HTTP ${problem.status}: ${problem.message}`
          : problem.message
      } finally {
        if (!request.signal.aborted) pending.value = false
      }
    }, manuallyRefreshed ? 0 : 550)
    onCleanup(() => {
      clearTimeout(timeout)
      request.abort()
    })
  },
  { immediate: true }
)

onBeforeUnmount(release)
</script>

<template>
  <aside class="live-pdf" aria-label="Автопредпросмотр PDF">
    <header class="live-pdf-bar">
      <div class="live-pdf-title">
        <strong>Live PDF</strong>
        <span v-if="mode">{{ mode }}</span>
      </div>
      <button class="mini" type="button" @click="refresh++">Обновить</button>
      <button class="mini" type="button" aria-label="Закрыть автопредпросмотр" @click="$emit('close')">×</button>
    </header>
    <div v-if="pending || error" class="live-pdf-status" role="status">
      <span v-if="pending">Обновляется…</span>
      <details v-else :open="!url" class="live-pdf-error">
        <summary>{{ url ? 'Ошибка рендеринга · показана последняя удачная версия' : 'Ошибка рендеринга' }}</summary>
        <pre>{{ error }}</pre>
      </details>
    </div>
    <iframe v-if="url" :src="`${url}#toolbar=0&navpanes=0&view=FitH`" title="Автоматический предпросмотр PDF" />
  </aside>
</template>

<style scoped>
.live-pdf {
  display:flex;
  flex-direction:column;
  min-width:0;
  min-height:0;
  overflow:hidden;
  border-inline-start:1px solid #d1d1d1;
  background:#f5f5f5;
}
.live-pdf-bar {
  display:flex;
  align-items:center;
  gap:6px;
  min-height:38px;
  padding:4px 8px;
  background:#fff;
  border-bottom:1px solid #ddd;
}
.live-pdf-title { display:flex; flex:1; min-width:0; align-items:baseline; gap:8px; }
.live-pdf-title span { color:#616161; font-size:11px; }
.live-pdf-status { padding:5px 8px; font-size:12px; }
.live-pdf-error { color:#a4262c; }
.live-pdf-error summary { cursor:pointer; }
.live-pdf-error pre { max-height:11rem; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere; }
.live-pdf iframe { flex:1; width:100%; min-height:0; border:0; }
@media (max-width:800px) { .live-pdf { border-inline-start:0; border-top:1px solid #d1d1d1; } }
</style>
