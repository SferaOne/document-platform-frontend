<script setup>
import { templatesApi, ApiError } from '../lib/api.mjs'
import {copy, initialPayload, factories, getAt,replaceAt,removeAt,moveAt,appendAt} from '../lib/model.mjs'
import {getChildSlots,insertUnit,relocate,removeUnit,slotContext,unitKind} from '../lib/units.mjs'
import {placeSelected,resizeUnit,resizeTable} from '../lib/palette.mjs'
import {availableWidthForNode} from '../lib/table-layout.mjs'
const templates=ref([]),selectedId=ref(''), selectedPath=ref(['layout']), payload=ref(initialPayload())
const template=ref(null),draftRevision=ref(0),versions=ref([]),busy=ref(false),busyAction=ref(''),message=ref(''),error=ref('')
const dirty=ref(false),previewUrl=ref(''),diagnostics=ref(null),activeTab=ref('layout'),pdfTab=ref(false),readOnly=ref(false)
const panelJson=ref(''),panelJsonError=ref(''),newCode=ref(''),newName=ref(''),publishComment=ref(''),actor=ref('editor')
const node=computed(()=>getAt(payload.value,selectedPath.value))
const selectedAvailableWidthMm=computed(()=>availableWidthForNode(payload.value,selectedPath.value))
const picker=ref(null), dragging=ref(null), armedKind=ref('')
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
async function run(action,fn){busy.value=true;busyAction.value=action;error.value='';message.value='';try{return await fn()}catch(e){error.value=e instanceof ApiError?`HTTP ${e.status}: ${e.message}`:(e?.message||String(e));return undefined}finally{busy.value=false;busyAction.value=''}}
async function loadTemplates(){await run('list',async()=>{templates.value=await templatesApi.list()})}
function resetPreview(){if(previewUrl.value){URL.revokeObjectURL(previewUrl.value);previewUrl.value=''}}
async function choose(id){if(dirty.value && !confirm('Изменения черновика не сохранены. Продолжить?'))return
 await run('load',async()=>{const [t,d,v]=await Promise.all([templatesApi.get(id),templatesApi.draft(id),templatesApi.versions(id)]);selectedId.value=id;template.value=t;payload.value=copy(d.payload);draftRevision.value=d.revision;versions.value=v;selectedPath.value=['layout'];picker.value=null;dragging.value=null;armedKind.value='';dirty.value=false;diagnostics.value=null;resetPreview();activeTab.value='layout';readOnly.value=false})}
function touch(next){payload.value=next;dirty.value=true;diagnostics.value=null;resetPreview()}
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
async function validate(){await run('validate',async()=>{diagnostics.value=await templatesApi.preview(payload.value,{},'validate');message.value=diagnostics.value.valid?'Валидация пройдена':`Найдено ошибок: ${diagnostics.value.issues?.length||0}`})}
async function resolve(){await run('resolve',async()=>{const result=await templatesApi.preview(payload.value,{},'resolve');const blob=new Blob([JSON.stringify(result,null,2)],{type:'application/json'});downloadBlob(blob,'resolved-layout.json');message.value='Resolved Layout сохранён'})}
async function render(format){await run(`render-${format}`,async()=>{const blob=await templatesApi.preview(payload.value,{},`render/${format}`,true);if(format==='pdf'){resetPreview();previewUrl.value=URL.createObjectURL(blob);pdfTab.value=true;activeTab.value='preview'}else downloadBlob(blob,`${template.value?.code||'draft'}.docx`);message.value=`${format.toUpperCase()} сформирован из текущего редактора без публикации`})}
function downloadBlob(blob,name){const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
async function create(){if(!newCode.value||!newName.value){error.value='Укажите код и название';return}await run('create',async()=>{const t=await templatesApi.create(newCode.value,newName.value,'',initialPayload());newCode.value='';newName.value='';templates.value=await templatesApi.list();await choose(t.id);message.value='Шаблон создан'})}
function setCanvas(path,value){const next=copy(payload.value);next.canvas??={};let current=next.canvas;for(let i=0;i<path.length-1;i++){if(!current[path[i]] || typeof current[path[i]]!=='object')current[path[i]]={};current=current[path[i]]}current[path.at(-1)]=value;touch(next)}
function setJsonPanel(key){panelJson.value=JSON.stringify(payload.value[key]||{},null,2);panelJsonError.value=''}
function applyJsonPanel(key){try{const parsed=JSON.parse(panelJson.value);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Требуется JSON-объект');const next=copy(payload.value);next[key]=parsed;touch(next);panelJsonError.value='';message.value='Изменение применено к локальному черновику'}catch(e){panelJsonError.value=e.message}}
function switchTab(tab){activeTab.value=tab;if(fields.some(f=>f.key===tab))setJsonPanel(tab)}
async function showVersion(v){await run('version',async()=>{const result=await (await import('../lib/api.mjs')).request(`templates/${selectedId.value}/versions/${v.number}`);if(dirty.value&&!confirm('Заменить несохранённые изменения для просмотра версии?'))return;payload.value=copy(result.payload);readOnly.value=true;dirty.value=false;selectedPath.value=['layout'];resetPreview();message.value=`Просмотр версии ${v.number} (только чтение). Вернуться к черновику можно через «Загрузить черновик»`})}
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
  <header class="topbar compact-topbar">
   <div class="brand compact-brand"><button class="toolbar-icon top-toggle" :aria-pressed="sidebarVisible" :title="sidebarVisible?'Скрыть шаблоны':'Показать шаблоны'" @click="sidebarVisible=!sidebarVisible">☰</button><div class="brand-mark">D</div><div><strong>Document Visual Editor</strong><small>M9 · Редактор шаблонов</small></div></div>
   <div class="top-actions"><span v-if="selectedId" class="top-current" :title="template?.code">{{currentName}}</span><span v-if="dirty" class="unsaved">● Не сохранено</span><span v-if="readOnly" class="tag">Только чтение</span><button class="btn subtle" :disabled="busy" @click="loadTemplates" title="Обновить список">↻</button><button class="btn" :disabled="busy||!selectedId||readOnly||!dirty" @click="save">Сохранить</button><button class="btn primary" :disabled="busy||!selectedId||dirty||readOnly" @click="publish">Опубликовать</button></div>
  </header>
  <div class="layout" :class="{'without-sidebar':!sidebarVisible}">
   <aside v-if="sidebarVisible" class="sidebar"><div class="sidebar-heading">Шаблоны <span class="count">{{templates.length}}</span><button class="toolbar-icon" title="Скрыть сайдбар" @click="sidebarVisible=false">‹</button></div><div class="new-template"><input v-model="newCode" placeholder="Код шаблона" aria-label="Код"/><input v-model="newName" placeholder="Название" aria-label="Название"/><button class="mini primary full" :disabled="busy" @click="create">+ Создать шаблон</button></div><div class="template-list"><button v-for="t in templates" :key="t.id" class="template-item" :class="{selected:selectedId===t.id}" @click="choose(t.id)"><strong>{{t.name}}</strong><small>{{t.code}}</small><span class="dot" :class="{'dot-live':t.activeVersionId}"/></button></div><div class="side-footer">PostgreSQL · REST API</div></aside>
   <main class="workspace" v-if="selectedId">
    <div class="workspace-header compact-workspace-header"><div class="document-identity"><span class="eyebrow" :title="template?.code">{{template?.code}}</span><span class="muted small">Черновик r{{draftRevision}} · v{{activeVersion?.number||'—'}}</span></div><div class="workspace-actions"><button class="btn subtle" :disabled="busy" @click="validate">Проверить</button><button class="btn subtle" :disabled="busy" @click="resolve">Resolve</button><button class="btn primary" :disabled="busy" @click="render('pdf')">PDF</button><button class="btn subtle" :disabled="busy" @click="render('docx')">DOCX ↓</button></div></div>
    <div v-if="error" class="alert error"><strong>Ошибка:</strong> {{error}} <button @click="error=''">×</button></div><div v-if="message" class="alert ok">{{message}}</div>
    <div class="tabbar"><button v-for="tab in [{id:'layout',name:'Layout'},{id:'canvas',name:'Canvas'},{id:'data',name:'Данные'},{id:'resources',name:'Фрагменты'},{id:'meta',name:'Meta'},{id:'style',name:'Style'},{id:'assets',name:'Assets'},{id:'preview',name:'PDF'}]" :key="tab.id" :class="{active:activeTab===tab.id}" @click="switchTab(tab.id)">{{tab.name}}</button></div>
    <div v-if="activeTab==='layout'" class="editor-workspace">
     <UnitPalette :armed-kind="armedKind" :read-only="readOnly" @choose="selectPaletteKind" @insert="insertPaletteSelected"/>
     <div class="canvas-toolbar">
      <div class="canvas-toolbar-left"><button class="mini panel-toggle" :aria-pressed="treeVisible" @click="treeVisible=!treeVisible">{{treeVisible?'◀':'▶'}} Структура Units</button><button class="mini" :disabled="readOnly||!armedKind" @click="insertPaletteSelected(armedKind)">+ Вставить {{armedKind||'Unit'}}</button><span v-if="armedKind" class="palette-placement-help">Выбран {{armedKind}} · укажи место на листе</span></div>
      <div class="canvas-toolbar-center"><button class="zoom-button" title="Уменьшить масштаб" :disabled="zoom<=ZOOM_MIN" @click="zoomOut">−</button><input class="zoom-slider" type="range" :min="ZOOM_MIN" :max="ZOOM_MAX" :step="5" :value="zoom" aria-label="Масштаб рабочей области" @input="setZoom($event.target.value)"/><button class="zoom-button" title="Увеличить масштаб" :disabled="zoom>=ZOOM_MAX" @click="zoomIn">+</button><button class="zoom-value" title="Сбросить масштаб до 100%" @click="resetZoom">{{zoomLabel}}</button></div>
      <div class="canvas-toolbar-right"><span class="muted small">Ctrl + колесо · масштаб</span><button class="mini panel-toggle" :aria-pressed="inspectorVisible" @click="inspectorVisible=!inspectorVisible">{{inspectorVisible?'▶':'◀'}} Свойства</button></div>
     </div>
     <div class="editor-grid" :style="{'grid-template-columns':editorColumns}"><section v-if="treeVisible" class="tree-panel"><div class="panel-title">Структура Units <button class="mini" title="Скрыть структуру" @click="treeVisible=false">×</button></div><UnitTree v-if="payload.layout" :root="payload" :path="['layout']" :selected="selectedPath" :read-only="readOnly" :drag-path="dragging" @select="selectedPath=$event" @insert="requestInsert" @transfer="acceptTransfer" @drag-start="startDrag" @drag-end="endDrag"/><div class="tree-add"><p class="muted small">Выберите компонент в верхней палитре, затем +; перенос за ⠿.</p></div></section><section class="design-panel" @wheel="onCanvasWheel"><DocumentCanvas :payload="payload" :selected="selectedPath" :read-only="readOnly" :zoom="zoom" :armed-kind="armedKind" @select="selectedPath=$event" @insert="requestInsert" @insert-kind="insertAtSlot" @resize="commitResize" @reorder="reorderAt" @transfer="acceptTransfer" @drag-start="startDrag" @drag-end="endDrag" @delete-unit="deleteUnitAt"/></section><section v-if="inspectorVisible" class="props-panel"><div class="panel-title">Свойства Unit <button class="mini" title="Скрыть свойства" @click="inspectorVisible=false">×</button></div><PropertyInspector :node="node" :available-width-mm="selectedAvailableWidthMm" :path="selectedPath" :read-only="readOnly" @change="replaceNode" @remove="removeNode" @move="moveNode" @append="appendNode"/><div v-if="diagnostics" class="diagnostics"><h3>Валидация <span :class="diagnostics.valid?'valid':'invalid'">{{diagnostics.valid?'OK':'Ошибки'}}</span></h3><p class="muted small">{{diagnostics.checkedStage}}</p><div v-for="(issue,i) in diagnostics.issues" :key="i" class="issue"><strong>{{issue.code}}</strong><p>{{issue.message}}</p><code>{{issue.path}}</code></div></div></section></div>
    </div>
    <div v-else-if="activeTab==='canvas'" class="settings-screen"><div class="settings-card"><h2>Параметры страницы (Canvas)</h2><p class="muted">Canvas хранится отдельно от Layout внутри одного JSONB-снимка.</p><div class="pair"><label>Формат<select :disabled="readOnly" :value="payload.canvas?.size||'A4'" @change="e=>setCanvas(['size'],e.target.value)"><option>A4</option><option>A3</option><option>Letter</option></select></label><label>Ориентация<select :disabled="readOnly" :value="paperMode" @change="e=>setCanvas(['orientation'],e.target.value)"><option value="portrait">Книжная</option><option value="landscape">Альбомная</option></select></label></div><div class="pair"><label v-for="m in ['top','bottom','left','right']" :key="m">{{ ({top:'Сверху',bottom:'Снизу',left:'Слева',right:'Справа'})[m] }} (мм)<input :disabled="readOnly" type="number" min="0" step="0.5" :value="payload.canvas?.margins?.[m+'Mm']??15" @change="e=>setCanvas(['margins',m+'Mm'],Number(e.target.value))"/></label></div></div></div>
    <div v-else-if="activeTab==='preview'" class="pdf-container"><div v-if="previewUrl" class="pdf-bar"><span>Предпросмотр текущего черновика · PDF</span></div><iframe v-if="previewUrl" :src="previewUrl" title="PDF preview" class="pdf-frame"/><div v-else class="empty-preview">Нажмите «PDF предпросмотр», чтобы увидеть точный результат рендеринга.</div></div>
    <div v-else class="settings-screen"><div class="settings-card"><h2>{{fields.find(x=>x.key===activeTab)?.title}} · JSON</h2><p class="muted">Редактирование дополнительных управляющих данных без потери неизвестных полей.</p><textarea v-model="panelJson" :disabled="readOnly" spellcheck="false" rows="24" class="code-input"/><div class="action-row"><button class="btn primary" :disabled="readOnly" @click="applyJsonPanel(activeTab)">Применить изменения</button><span v-if="panelJsonError" class="error">{{panelJsonError}}</span></div></div></div>
    <div class="bottom-panel"><details><summary>Версии и публикация ({{versions.length}})</summary><div class="version-tools"><label>Комментарий к версии<input v-model="publishComment" placeholder="Что изменилось" :disabled="readOnly"/></label><label>Автор<input v-model="actor" :disabled="readOnly"/></label><button class="mini" @click="loadDraft">Загрузить черновик</button></div><div v-for="v in versions" :key="v.id" class="version-item"><span>v{{v.number}} · {{v.createdBy||'—'}} · {{v.comment||'без комментария'}}</span><button class="mini" @click="showVersion(v)">Просмотреть</button></div></details></div>
   </main>
   <main v-else class="empty-workspace"><div class="welcome-icon">▧</div><h1>Редактор шаблонов документов</h1><p>Выберите шаблон слева либо создайте новый. Редактирование работает с черновиками в PostgreSQL. Опубликованные версии неизменяемы.</p><p class="muted">Визуальная схема не заменяет точный рендеринг — используйте PDF предпросмотр.</p></main>
  </div>
 </div>
</template>
