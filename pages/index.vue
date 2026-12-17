<script setup>
import NewTemplateDialog from '../components/NewTemplateDialog.vue'
import LivePdfPreview from '../components/LivePdfPreview.vue'
import { templatesApi, ApiError, request } from '../lib/api.mjs'
import {copy, initialPayload, factories, getAt,replaceAt,removeAt,moveAt,appendAt} from '../lib/model.mjs'
import {getChildSlots,insertUnit,relocate,removeUnit,slotContext,unitKind} from '../lib/units.mjs'
import {placeSelected,resizeUnit,resizeTable} from '../lib/palette.mjs'
import {availableWidthForNode} from '../lib/table-layout.mjs'
import {startTextPayload, templateFormats} from '../lib/text-formats.mjs'
const templates=ref([]),selectedId=ref(''), selectedPath=ref(['layout']), payload=ref(initialPayload())
const template=ref(null),draftRevision=ref(0),versions=ref([]),busy=ref(false),busyAction=ref(''),message=ref(''),error=ref('')
const livePreview=ref(false),previewSession=ref(0)
const dirty=ref(false),previewUrl=ref(''),diagnostics=ref(null),activeTab=ref('layout'),pdfTab=ref(false),readOnly=ref(false)
const panelJson=ref(''),panelJsonError=ref(''),publishComment=ref(''),actor=ref('editor')
const node=computed(()=>getAt(payload.value,selectedPath.value))
const selectedAvailableWidthMm=computed(()=>availableWidthForNode(payload.value,selectedPath.value))
const picker=ref(null), dragging=ref(null), armedKind=ref(''), paletteDragging=ref(false)
const createOpen=ref(false), resolvedSource=ref(null), conversionWarnings=ref([])
const activeFormat=computed(()=>templateFormats.find(format=>format.id===(payload.value.format||'json')))
const textMode=computed(()=>activeFormat.value.id!=='json')
const resolvedDocument=computed(()=>textMode.value && resolvedSource.value!==null
 ? {format:activeFormat.value.id,source:resolvedSource.value}
 : null)
const lastJsonDraft=shallowRef(null)
const latestJsonVersion=computed(()=>versions.value.find(version=>(version.format||'json')==='json'))
const jsonLayoutInput=ref(null)
const tabs=computed(()=>[
 ...(textMode.value
   ? [{id:'source',name:'Исходник'},{id:'data',name:'Данные'},{id:'resources',name:'Фрагменты Jinja'},{id:'meta',name:'Meta'}]
   : [{id:'layout',name:'Layout'},...fields.map(field=>({id:field.key,name:field.title}))]),
 {id:'preview',name:'PDF'}
])
// Workspace UI state is independent of the persisted template payload.
const sidebarVisible=ref(true), treeVisible=ref(true), inspectorVisible=ref(true)
const zoom=ref(100)
const ZOOM_MIN=40, ZOOM_MAX=200, ZOOM_STEP=10
const zoomLabel=computed(()=>`${zoom.value}%`)
const editorColumns=computed(()=>[
 treeVisible.value?'minmax(185px,240px)':null,
 'minmax(0,1fr)',
 inspectorVisible.value?'minmax(250px,325px)':null
].filter(Boolean).join(' '))
function setZoom(value){const n=Number(value);if(Number.isFinite(n))zoom.value=Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,Math.round(n/5)*5))}
function zoomIn(){setZoom(zoom.value+ZOOM_STEP)}
function zoomOut(){setZoom(zoom.value-ZOOM_STEP)}
function resetZoom(){setZoom(100)}
function onCanvasWheel(event){if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();setZoom(zoom.value+(event.deltaY<0?ZOOM_STEP:-ZOOM_STEP))}

function selectPaletteKind(kind){armedKind.value=armedKind.value===kind?'':kind;error.value=''}
function insertPaletteSelected(kind){
 if(readOnly.value)return
 try{const r=placeSelected(payload.value,selectedPath.value,kind);touch(r.root);selectedPath.value=r.path;armedKind.value=''}catch(e){error.value=e.message}
}
function insertAtSlot({slotPath,index,kind}){
 if(readOnly.value)return
 const actual=kind||armedKind.value
 if(!actual){error.value='Выберите компонент на палитре Standard / Layout / Jinja';return}
 try{const r=insertUnit(payload.value,slotPath,actual,index,slotContext(payload.value,slotPath));touch(r.root);selectedPath.value=r.path;armedKind.value=''}catch(e){error.value=e.message}
}
function requestInsert({slotPath,index}){insertAtSlot({slotPath,index})}
function commitResize({path,axis,mm}){
 if(readOnly.value)return
 try{const available=availableWidthForNode(payload.value,path);touch(axis==='widthMm'&&unitKind(getAt(payload.value,path))==='table'?resizeTable(payload.value,path,mm,available):resizeUnit(payload.value,path,axis,mm));selectedPath.value=path}catch(e){error.value=e.message}
}
function reorderAt({path,delta}){
 if(readOnly.value||!Number.isInteger(path.at(-1)))return
 const sibling=getAt(payload.value,path.slice(0,-1))
 const target=path.at(-1)+delta
 if(!Array.isArray(sibling)||target<0||target>=sibling.length)return
 try{const r=relocate(payload.value,path,path.slice(0,-1),target+(delta>0?1:0));touch(r.root);selectedPath.value=r.path}catch(e){error.value=e.message}
}
function acceptTransfer({slotPath,index}){
 if(readOnly.value||!dragging.value)return
 try{const r=relocate(payload.value,dragging.value,slotPath,index);touch(r.root);selectedPath.value=r.path}catch(e){error.value=e.message}finally{dragging.value=null}
}
function startDrag(path){dragging.value=path}
function endDrag(){dragging.value=null}
function addForSelection(){
 const slots=getChildSlots(payload.value,selectedPath.value)
 if(!armedKind.value){error.value='Сначала выберите Unit на палитре';return}
 if(slots.length){insertAtSlot({slotPath:slots[0].path,index:(getAt(payload.value,slots[0].path)||[]).length});return}
 const path=selectedPath.value
 if(typeof path.at(-1)==='number')requestInsert({slotPath:path.slice(0,-1),index:path.at(-1)+1})
 else error.value='Выбери контейнер или элемент внутри коллекции'
}
const currentName=computed(()=>template.value?.name||'Новый шаблон')
const activeVersion=computed(()=>versions.value.find(v=>String(v.id)===String(template.value?.activeVersionId)))
const paperMode=computed(()=>payload.value.canvas?.orientation||'portrait')
const isRoot=computed(()=>selectedPath.value.length===1)
const fields=[{key:'canvas',title:'Canvas'},{key:'data',title:'Данные'},{key:'resources',title:'Фрагменты'},{key:'meta',title:'Meta'},{key:'style',title:'Style'},{key:'assets',title:'Assets'}]
async function run(action,fn){
 busy.value=true
 busyAction.value=action
 error.value=''
 message.value=''
 try{return await fn()}
 catch(e){
  const legacyConversion=action==='convert' && e instanceof ApiError &&
   e.status===422 && e.detail?.code==='FORMAT_CONVERSION_UNSUPPORTED'
  const legacy=e instanceof ApiError && (
   (['convert','create'].includes(action) && e.status===404) ||
   (textMode.value && e.status===422 && e.detail?.code==='TEMPLATE_PAYLOAD_INVALID' && e.message.includes('layout object required'))
  )
  if(legacyConversion){
   error.value='Подключён backend без обратной конвертации. Перезапустите Document Platform из обновлённой сборки.'
  }else if(legacy){
   error.value='Подключён backend старой версии. Запустите обновлённый Document Platform.'
  }else{
   error.value=e instanceof ApiError?`HTTP ${e.status}: ${e.message}`:(e?.message||String(e))
  }
 }finally{busy.value=false;busyAction.value=''}
}
async function loadTemplates(){await run('list',async()=>{templates.value=await templatesApi.list()})}
function resetPreview(){if(previewUrl.value){URL.revokeObjectURL(previewUrl.value);previewUrl.value=''}}
function confirmDiscard() {
 return !dirty.value || confirm('Изменения черновика не сохранены. Продолжить?')
}
async function choose(id) {
 if(confirmDiscard()) await run('load',()=>loadTemplate(id))
}
async function loadTemplate(id) {
 const [t,d,v]=await Promise.all([templatesApi.get(id),templatesApi.draft(id),templatesApi.versions(id)])
 selectedId.value=id;template.value=t;draftRevision.value=d.revision;versions.value=v
 selectedPath.value=['layout'];picker.value=null;dragging.value=null;armedKind.value=''
 dirty.value=false;resetPreview();setPayloadMode(d.payload);readOnly.value=false
}
function touch(next){payload.value=next;dirty.value=true;diagnostics.value=null;resolvedSource.value=null;resetPreview()}
function setPayloadMode(next) {
 previewSession.value++
 lastJsonDraft.value=null
 conversionWarnings.value=[]
 payload.value=copy(next)
 resolvedSource.value=null
 diagnostics.value=null
 activeTab.value=textMode.value?'source':'layout'
}
async function selectFormat(event) {
 const from=activeFormat.value.id
 const format=event.target.value
 event.target.value=from
 if(readOnly.value||busy.value||format===from)return
 const previous=payload.value
 await run('convert',async()=>{
  const lookUpHistory=from!=='json'&&!previous.jsonOrigin
  const result=await templatesApi.convert(previous,format,lookUpHistory?selectedId.value:null)
  const warnings=result.warnings||[]
  if(warnings.some(warning=>warning.code==='JSON_ORIGIN_FROM_HISTORY') &&
     !confirm('Найден сохранённый JSON Layout этого шаблона. Применение заменит текущий текстовый исходник. Сменить формат на основе JSON Layout?'))return
  if(warnings.some(warning=>warning.code==='TEXT_SOURCE_DIFFERS_FROM_JSON') &&
     !confirm('Результат построен из эталонного JSON Layout. Применение заменит ручные правки текстового исходника. Сменить формат?'))return
  if(warnings.some(warning=>warning.code==='TEXT_SOURCE_EXPANDED') &&
     !confirm('Документ на текущих данных подготовлен. После смены формата теги Jinja и код исходника потребуется настроить заново. Применить результат к черновику?'))return
  if(from==='json')lastJsonDraft.value=copy(previous)
  conversionWarnings.value=warnings
  touch(result.payload)
  selectedPath.value=['layout']
  activeTab.value=textMode.value?'source':'layout'
  message.value='Формат черновика изменён. Проверьте результат перед сохранением.'
 })
}
function requestReconversion(){
 if(payload.value.jsonOrigin?.model||lastJsonDraft.value||latestJsonVersion.value)void reconvertFromJson()
 else jsonLayoutInput.value?.click()
}
async function reconvertFromFile(event){
 const file=event.target.files?.[0]
 event.target.value=''
 if(file)await reconvertFromJson(file)
}
async function reconvertFromJson(file){
 if(readOnly.value||busy.value||!textMode.value)return
 const current=payload.value
 const canonical=current.jsonOrigin?.model
 const cachedJson=lastJsonDraft.value
 const version=latestJsonVersion.value
 const base=file?.name||(canonical?'эталонный JSON Layout':cachedJson?'JSON Layout текущего сеанса':`JSON Layout версии v${version.number}`)
 if(!confirm(`Заменить текстовый исходник и его фрагменты результатом конвертации из «${base}»?`))return
 await run('convert',async()=>{
  const imported=file?await templatesApi.importFile(file,'json'):null
  const json=imported?.payload||canonical||cachedJson||(await templatesApi.version(selectedId.value,version.number)).payload
  const draft={
   ...json,
   data:current.data||{},
   meta:current.meta||{},
   assets:{...current.assets,...json.assets}
  }
  const result=await templatesApi.convert(draft,activeFormat.value.id)
  lastJsonDraft.value=copy(draft)
  conversionWarnings.value=[...(imported?.warnings||[]),...(result.warnings||[])]
  touch(result.payload)
  selectedPath.value=['layout']
  activeTab.value='source'
  message.value='Исходник черновика обновлён из JSON Layout. Проверьте PDF перед сохранением.'
 })
}
function editSource(source) {
 if(!readOnly.value&&!busy.value)touch({...payload.value,source})
}
function replaceNode(next){touch(replaceAt(payload.value,selectedPath.value,next))}
function appendNode(kind){
 if(readOnly.value)return
 // Existing inspector shortcut: add to first compatible slot or next to selection.
 const slots=getChildSlots(payload.value,selectedPath.value)
 let candidate=slots.find(s=>s.kinds.includes(kind))
 let slotPath,index
 if(candidate){slotPath=candidate.path;index=(getAt(payload.value,slotPath)||[]).length}
 else if(Number.isInteger(selectedPath.value.at(-1))){slotPath=selectedPath.value.slice(0,-1);index=selectedPath.value.at(-1)+1}
 else {error.value='Выберите допустимый контейнер';return}
 try{const r=insertUnit(payload.value,slotPath,kind,index,slotContext(payload.value,slotPath));touch(r.root);selectedPath.value=r.path}catch(e){error.value=e.message}
}
function deleteUnitAt(path){
 if(readOnly.value||!Array.isArray(path)||path.length<=1||!Number.isInteger(path.at(-1)))return
 const target=getAt(payload.value,path)
 if(!target)return
 const kind=unitKind(target)
 // Confirmation is required for both the canvas action and the Property Inspector.
 if(!window.confirm(`Удалить Unit «${kind}» и всё его вложенное содержимое?\nДействие изменит текущий черновик.`))return
 try{
  const r=removeUnit(payload.value,path)
  touch(r.root)
  selectedPath.value=r.path
 }catch(e){error.value=e.message}
}
function removeNode(){deleteUnitAt(selectedPath.value)}
function moveNode(delta){if(readOnly.value||!Number.isInteger(selectedPath.value.at(-1)))return
 try{const path=selectedPath.value;const target=path.at(-1)+delta;if(target<0||target>=getAt(payload.value,path.slice(0,-1)).length)return
 const r=relocate(payload.value,path,path.slice(0,-1),target+(delta>0?1:0));touch(r.root);selectedPath.value=r.path}catch(e){error.value=e.message}
}
async function save(){if(!selectedId.value)return;await run('save',async()=>{const d=await templatesApi.save(selectedId.value,draftRevision.value,payload.value);draftRevision.value=d.revision;payload.value=copy(d.payload);dirty.value=false;message.value=`Черновик сохранён (revision ${draftRevision.value})`})}
async function publish(){if(dirty.value){error.value='Сначала сохраните черновик';return}if(!confirm('Создать новую неизменяемую опубликованную версию?'))return
 await run('publish',async()=>{const version=await templatesApi.publish(selectedId.value,draftRevision.value,publishComment.value,actor.value);[template.value,versions.value]=await Promise.all([templatesApi.get(selectedId.value),templatesApi.versions(selectedId.value)]);message.value=`Опубликована версия ${version.number}`})}
async function validate(){
 await run('validate',async()=>{
  diagnostics.value=resolvedDocument.value
   ? await templatesApi.validateSource(resolvedDocument.value)
   : await templatesApi.preview(payload.value,{},'validate')
  message.value=diagnostics.value.valid?'Валидация пройдена':`Найдено ошибок: ${diagnostics.value.issues?.length||0}`
 })
}
async function resolve(){await run('resolve',async()=>{
 const result=await templatesApi.preview(payload.value,{},'resolve')
 if(textMode.value){
  editResolved(result.source)
  switchTab('source')
  return
 }
 const blob=new Blob([JSON.stringify(result,null,2)],{type:'application/json'})
 downloadBlob(blob,'resolved-layout.json')
 message.value='Resolved Layout сохранён'
})}
function editResolved(source) {
 resolvedSource.value=source
 diagnostics.value=null
 resetPreview()
}
async function loadSource(file){
 if(busy.value||!file)return
 const extension=activeFormat.value.extension
 await run('open-source',async()=>{
  if(!file.name.toLowerCase().endsWith(`.${extension}`))throw Error(`Выберите файл .${extension}`)
  const source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
  if(!source.trim())throw Error('Файл пуст')
  editResolved(source)
 })
}
function downloadSource(){
 if(!resolvedSource.value)return
 downloadBlob(new Blob([resolvedSource.value],{type:'text/plain;charset=utf-8'}),`${template.value?.code||'draft'}.${activeFormat.value.extension}`)
}
function toggleLivePreview(){
 livePreview.value=!livePreview.value
 if(livePreview.value && activeTab.value==='preview') switchTab(textMode.value?'source':'layout')
}
async function render(format){
 if(busy.value)return
 await run(`render-${format}`,async()=>{
  const resolved=resolvedDocument.value
  const blob=resolved ? await templatesApi.exportSource(resolved,format)
   : await templatesApi.preview(payload.value,{},`render/${format}`,true)
  if(format==='pdf'){
   resetPreview();previewUrl.value=URL.createObjectURL(blob);pdfTab.value=true;activeTab.value='preview'
  }else downloadBlob(blob,`${template.value?.code||'draft'}.${format}`)
  message.value=`${format.toUpperCase()} сформирован из ${resolved?'готового документа':'открытого шаблона'}`
 })
}
function downloadBlob(blob,name){const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function openCreate() {
 error.value=''
 createOpen.value=true
}
async function create({code,name,format,file}) {
 if(busy.value||!confirmDiscard())return
 await run('create',async()=>{
  const result=file ? await templatesApi.importFile(file,format) :
   {payload:format==='json'?initialPayload():startTextPayload(format),warnings:[]}
  const created=await templatesApi.create(code,name,'',result.payload)
  createOpen.value=false
  templates.value=[created,...templates.value]
  await loadTemplate(created.id)
  conversionWarnings.value=result.warnings||[]
  message.value='Черновик создан'
 })
}
function downloadTemplate() {
 const content=new Blob([JSON.stringify(payload.value,null,2)],{type:'application/json'})
 downloadBlob(content,`${template.value.code}.template.json`)
}
function setCanvas(path,value){const next=copy(payload.value);next.canvas??={};let current=next.canvas;for(let i=0;i<path.length-1;i++){if(!current[path[i]] || typeof current[path[i]]!=='object')current[path[i]]={};current=current[path[i]]}current[path.at(-1)]=value;touch(next)}
function setJsonPanel(key){panelJson.value=JSON.stringify(payload.value[key]||{},null,2);panelJsonError.value=''}
function applyJsonPanel(key){try{const parsed=JSON.parse(panelJson.value);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Требуется JSON-объект');const next=copy(payload.value);next[key]=parsed;touch(next);panelJsonError.value='';message.value='Изменение применено к локальному черновику'}catch(e){panelJsonError.value=e.message}}
function switchTab(tab){activeTab.value=tab;if(fields.some(f=>f.key===tab))setJsonPanel(tab)}
async function showVersion(v){await run('version',async()=>{const result=await request(`templates/${selectedId.value}/versions/${v.number}`);if(dirty.value&&!confirm('Заменить несохранённые изменения для просмотра версии?'))return;setPayloadMode(result.payload);readOnly.value=true;dirty.value=false;selectedPath.value=['layout'];resetPreview();message.value=`Просмотр версии ${v.number} (только чтение). Вернуться к черновику можно через «Загрузить черновик»`})}
async function loadDraft(){await choose(selectedId.value)}
onMounted(()=>{
 try {const ui=JSON.parse(localStorage.getItem('document-visual-editor.ui')||'{}');
 if(typeof ui.sidebarVisible==='boolean')sidebarVisible.value=ui.sidebarVisible;
 if(typeof ui.treeVisible==='boolean')treeVisible.value=ui.treeVisible;
 if(typeof ui.inspectorVisible==='boolean')inspectorVisible.value=ui.inspectorVisible;
 if(Number.isFinite(ui.zoom))setZoom(ui.zoom)}catch{}
 loadTemplates()
})
watch([sidebarVisible,treeVisible,inspectorVisible,zoom],()=>{
 try{localStorage.setItem('document-visual-editor.ui',JSON.stringify({sidebarVisible:sidebarVisible.value,treeVisible:treeVisible.value,inspectorVisible:inspectorVisible.value,zoom:zoom.value}))}catch{}
})
onBeforeUnmount(resetPreview)
</script>
<template>
 <div class="app-shell">
  <NewTemplateDialog :open="createOpen" :busy="busy" :error="error" @close="createOpen=false" @create="create"/>
  <header class="topbar compact-topbar">
   <div class="brand compact-brand"><button class="toolbar-icon top-toggle" :aria-pressed="sidebarVisible" :title="sidebarVisible?'Скрыть шаблоны':'Показать шаблоны'" @click="sidebarVisible=!sidebarVisible">☰</button><div class="brand-mark">D</div><div><strong>Document Visual Editor</strong><small>M9 · Редактор шаблонов</small></div></div>
   <div class="top-actions"><span v-if="selectedId" class="top-current" :title="template?.code">{{currentName}}</span><span v-if="dirty" class="unsaved">● Не сохранено</span><span v-if="readOnly" class="tag">Только чтение</span><button class="btn subtle" :disabled="busy" @click="loadTemplates" title="Обновить список">↻</button><button class="btn" :disabled="busy||!selectedId||readOnly||!dirty" @click="save">Сохранить</button><button class="btn primary" :disabled="busy||!selectedId||dirty||readOnly" @click="publish">Опубликовать</button></div>
  </header>
  <div class="layout" :class="{'without-sidebar':!sidebarVisible}">
   <aside v-if="sidebarVisible" class="sidebar"><div class="sidebar-heading">Шаблоны <span class="count">{{templates.length}}</span><button class="toolbar-icon" title="Скрыть сайдбар" @click="sidebarVisible=false">‹</button></div><div class="new-template"><button class="mini primary full" :disabled="busy" @click="openCreate">+ Создать шаблон</button></div><div class="template-list"><button v-for="t in templates" :key="t.id" :disabled="busy" class="template-item" :class="{selected:selectedId===t.id}" @click="choose(t.id)"><strong>{{t.name}}</strong><small>{{t.code}}</small><span class="dot" :class="{'dot-live':t.activeVersionId}"/></button></div><div class="side-footer">PostgreSQL · REST API</div></aside>
   <main class="workspace" v-if="selectedId">
    <div class="workspace-header compact-workspace-header" :class="{'text-workspace-header':textMode}"><div class="document-identity"><span class="eyebrow" :title="template?.code">{{template?.code}}</span><span class="muted small">Черновик r{{draftRevision}} · v{{activeVersion?.number||'—'}}</span></div><div class="workspace-actions"><label>Формат <select aria-label="Формат" :value="activeFormat.id" :disabled="readOnly||busy" @change="selectFormat"><option v-for="format in templateFormats" :key="format.id" :value="format.id">{{format.label}}</option></select></label><template v-if="textMode && !readOnly"><input ref="jsonLayoutInput" type="file" accept=".json,application/json" hidden @change="reconvertFromFile"><button class="btn subtle" :disabled="busy" @click="requestReconversion">Повторить конвертацию из JSON</button></template><button class="btn subtle" :disabled="busy" @click="downloadTemplate">Экспорт шаблона ↓</button><button class="btn subtle" :disabled="busy" @click="validate">Проверить</button><button class="btn subtle" :disabled="busy" @click="resolve">{{textMode?'Развернуть шаблон':'Resolve'}}</button><button class="btn subtle live-preview-toggle" type="button" :aria-pressed="livePreview" aria-label="Автопредпросмотр PDF" @click="toggleLivePreview">Live PDF</button><button class="btn primary" :disabled="busy" @click="render('pdf')">PDF</button><button class="btn subtle" :disabled="busy" @click="render('docx')">DOCX ↓</button><button v-if="textMode" class="btn subtle" :disabled="busy" @click="render('html')">HTML ↓</button><button v-if="textMode" class="btn subtle" :disabled="busy" @click="render('xlsx')">XLSX ↓</button></div></div>
    <div v-if="error" class="alert error"><strong>Ошибка:</strong> {{error}} <button @click="error=''">×</button></div><div v-if="message" class="alert ok">{{message}}</div>
    <div class="tabbar"><button v-for="tab in tabs" :key="tab.id" :class="{active:activeTab===tab.id}" @click="switchTab(tab.id)">{{tab.name}}</button></div>
    <div class="workspace-content" :class="{'with-live-preview':livePreview && activeTab!=='preview'}">
     <div class="workspace-editing">
    <TextTemplateEditor v-if="activeTab==='source'" :source="payload.source" :resolved="resolvedSource"
     :format="activeFormat.label" :extension="activeFormat.extension" :read-only="readOnly" :busy="busy" :compact="livePreview"
     @update:source="editSource" @update:resolved="editResolved" @resolve="resolve"
     @download="downloadSource" @open="loadSource"/>
    <details v-if="conversionWarnings.length" open class="conversion-warnings">
     <summary>Проверить после переноса ({{ conversionWarnings.length }})</summary>
     <ul>
      <li v-for="(warning,index) in conversionWarnings" :key="index">
       {{ warning.message }} <code>{{ warning.path }}</code>
      </li>
     </ul>
    </details>
    <section v-if="textMode && diagnostics && !diagnostics.valid" class="diagnostics">
     <div v-for="(issue,index) in diagnostics.issues" :key="index" class="issue">
      <strong>{{issue.code}}</strong><p>{{issue.message}}</p>
     </div>
    </section>
    <div v-if="activeTab==='layout'" class="editor-workspace">
     <UnitPalette :armed-kind="armedKind" :read-only="readOnly" @choose="selectPaletteKind" @insert="insertPaletteSelected" @drag-state="paletteDragging=$event"/>
     <div class="canvas-toolbar">
      <div class="canvas-toolbar-left"><button class="mini panel-toggle" :aria-pressed="treeVisible" @click="treeVisible=!treeVisible">{{treeVisible?'◀':'▶'}} Структура Units</button><button class="mini" :disabled="readOnly||!armedKind" @click="insertPaletteSelected(armedKind)">+ Вставить {{armedKind||'Unit'}}</button><span v-if="armedKind" class="palette-placement-help">Выбран {{armedKind}} · укажи место на листе</span></div>
      <div class="canvas-toolbar-center"><button class="zoom-button" title="Уменьшить масштаб" :disabled="zoom<=ZOOM_MIN" @click="zoomOut">−</button><input class="zoom-slider" type="range" :min="ZOOM_MIN" :max="ZOOM_MAX" :step="5" :value="zoom" aria-label="Масштаб рабочей области" @input="setZoom($event.target.value)"/><button class="zoom-button" title="Увеличить масштаб" :disabled="zoom>=ZOOM_MAX" @click="zoomIn">+</button><button class="zoom-value" title="Сбросить масштаб до 100%" @click="resetZoom">{{zoomLabel}}</button></div>
      <div class="canvas-toolbar-right"><span class="muted small">Ctrl + колесо · масштаб</span><button class="mini panel-toggle" :aria-pressed="inspectorVisible" @click="inspectorVisible=!inspectorVisible">{{inspectorVisible?'▶':'◀'}} Свойства</button></div>
     </div>
     <div class="editor-grid" :style="{'grid-template-columns':editorColumns}"><section v-if="treeVisible" class="tree-panel"><div class="panel-title">Структура Units <button class="mini" title="Скрыть структуру" @click="treeVisible=false">×</button></div><UnitTree v-if="payload.layout" :root="payload" :path="['layout']" :selected="selectedPath" :read-only="readOnly" :drag-path="dragging" @select="selectedPath=$event" @insert="requestInsert" @transfer="acceptTransfer" @drag-start="startDrag" @drag-end="endDrag"/><div class="tree-add"><p class="muted small">Выберите компонент в верхней палитре, затем +; перенос за ⠿.</p></div></section><section class="design-panel" @wheel="onCanvasWheel"><DocumentCanvas :drag-active="Boolean(dragging)||paletteDragging" :payload="payload" :selected="selectedPath" :read-only="readOnly" :zoom="zoom" :armed-kind="armedKind" @select="selectedPath=$event" @insert="requestInsert" @insert-kind="insertAtSlot" @resize="commitResize" @reorder="reorderAt" @transfer="acceptTransfer" @drag-start="startDrag" @drag-end="endDrag" @delete-unit="deleteUnitAt"/></section><section v-if="inspectorVisible" class="props-panel"><div class="panel-title">Свойства Unit <button class="mini" title="Скрыть свойства" @click="inspectorVisible=false">×</button></div><PropertyInspector :node="node" :available-width-mm="selectedAvailableWidthMm" :path="selectedPath" :read-only="readOnly" @change="replaceNode" @remove="removeNode" @move="moveNode" @append="appendNode" @preview="render('pdf')"/><div v-if="diagnostics" class="diagnostics"><h3>Валидация <span :class="diagnostics.valid?'valid':'invalid'">{{diagnostics.valid?'OK':'Ошибки'}}</span></h3><p class="muted small">{{diagnostics.checkedStage}}</p><div v-for="(issue,i) in diagnostics.issues" :key="i" class="issue"><strong>{{issue.code}}</strong><p>{{issue.message}}</p><code>{{issue.path}}</code></div></div></section></div>
    </div>
    <div v-else-if="activeTab==='canvas'" class="settings-screen"><div class="settings-card"><h2>Параметры страницы (Canvas)</h2><p class="muted">Canvas хранится отдельно от Layout внутри одного JSONB-снимка.</p><div class="pair"><label>Формат<select :disabled="readOnly" :value="payload.canvas?.size||'A4'" @change="e=>setCanvas(['size'],e.target.value)"><option>A4</option><option>A3</option><option>Letter</option></select></label><label>Ориентация<select :disabled="readOnly" :value="paperMode" @change="e=>setCanvas(['orientation'],e.target.value)"><option value="portrait">Книжная</option><option value="landscape">Альбомная</option></select></label></div><div class="pair"><label v-for="m in ['top','bottom','left','right']" :key="m">{{ ({top:'Сверху',bottom:'Снизу',left:'Слева',right:'Справа'})[m] }} (мм)<input :disabled="readOnly" type="number" min="0" step="0.5" :value="payload.canvas?.margins?.[m+'Mm']??15" @change="e=>setCanvas(['margins',m+'Mm'],Number(e.target.value))"/></label></div></div></div>
    <div v-else-if="activeTab==='preview'" class="pdf-container"><div v-if="previewUrl" class="pdf-bar"><span>Предпросмотр · PDF</span></div><iframe v-if="previewUrl" :src="previewUrl" title="PDF preview" class="pdf-frame"/><div v-else class="empty-preview">Нажмите PDF, чтобы открыть предпросмотр.</div></div>
    <div v-else-if="activeTab!=='source'" class="settings-screen"><div class="settings-card"><h2>{{fields.find(x=>x.key===activeTab)?.title}} · JSON</h2><p v-if="textMode && activeTab==='resources'" class="muted">Задайте имена фрагментов и их текст в JSON. В шаблоне используйте <code>{% include 'parts/footer.j2' %}</code>. Если фрагмент завершает строку, добавьте <code>\n</code> в конец его значения.</p><textarea v-model="panelJson" :disabled="readOnly" spellcheck="false" rows="24" class="code-input"/><div class="action-row"><button class="btn primary" :disabled="readOnly" @click="applyJsonPanel(activeTab)">Применить изменения</button><span v-if="panelJsonError" class="error">{{panelJsonError}}</span></div></div></div>
     </div>
     <LivePdfPreview v-if="livePreview && activeTab!=='preview'" :key="`${previewSession}:${activeFormat.id}`"
      :payload="payload" :resolved="resolvedDocument" @close="livePreview=false"/>
    </div>
    <div class="bottom-panel"><details><summary>Версии и публикация ({{versions.length}})</summary><div class="version-tools"><label>Комментарий к версии<input v-model="publishComment" placeholder="Что изменилось" :disabled="readOnly"/></label><label>Автор<input v-model="actor" :disabled="readOnly"/></label><button class="mini" @click="loadDraft">Загрузить черновик</button></div><div v-for="v in versions" :key="v.id" class="version-item"><span>v{{v.number}} · {{v.format||'json'}} · {{v.createdBy||'—'}} · {{v.comment||'без комментария'}}</span><button class="mini" @click="showVersion(v)">Просмотреть</button></div></details></div>
   </main>
   <main v-else class="empty-workspace"><div class="welcome-icon">▧</div><h1>Редактор шаблонов документов</h1><p>Выберите шаблон слева либо создайте новый. Редактирование работает с черновиками в PostgreSQL. Опубликованные версии неизменяемы.</p><p class="muted">Визуальная схема не заменяет точный рендеринг — используйте PDF предпросмотр.</p></main>
  </div>
 </div>
</template>
