<script setup>
import {copy} from '../lib/model.mjs'
import {unitKind,displayName} from '../lib/units.mjs'
const props=defineProps({node:{type:Object,default:null},path:{type:Array,required:true},readOnly:{type:Boolean,default:false},availableWidthMm:{type:Number,default:0}})
const emit=defineEmits(['change','remove','move','append','preview'])
const expanded=ref(false),jsonText=ref(''),jsonError=ref(''),rawOpen=ref(false)
const nodeType=computed(()=>unitKind(props.node))
const nodeTitle=computed(()=>displayName(props.node))
const pathKey=computed(()=>JSON.stringify(props.path))
watch(()=>[pathKey.value,props.node],()=>{jsonText.value=props.node?JSON.stringify(props.node,null,2):'';jsonError.value=''}, {immediate:true})
watch(pathKey,()=>{expanded.value=false;rawOpen.value=false})
function apply(next){emit('change',next)}
function preview(){expanded.value=false;emit('preview')}
function saveJson(){try{const parsed=JSON.parse(jsonText.value);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Требуется JSON-объект');jsonError.value='';apply(parsed)}catch(e){jsonError.value=e.message}}
function onEscape(e){if(e.key==='Escape')expanded.value=false}
watch(expanded,(open)=>{if(import.meta.client){document.body.classList.toggle('property-modal-open',open);if(open)window.addEventListener('keydown',onEscape);else window.removeEventListener('keydown',onEscape)}})
onBeforeUnmount(()=>{if(import.meta.client){document.body.classList.remove('property-modal-open');window.removeEventListener('keydown',onEscape)}})
const canAppend=computed(()=>['section','container'].includes(nodeType.value))
</script>
<template>
 <div v-if="node" class="inspector">
  <header class="inspector-header"><div><strong>Property Editor</strong><div class="muted small">{{nodeTitle}}</div></div><button class="mini" @click="expanded=!expanded" :aria-label="expanded?'Свернуть редактор':'Открыть модальное окно'">{{expanded?'Свернуть':'⛶ Развернуть'}}</button></header>
  <div v-if="path.length && !readOnly" class="action-row"><button class="mini" @click="emit('move',-1)">↑ Выше</button><button class="mini" @click="emit('move',1)">↓ Ниже</button><button class="mini danger" @click="emit('remove')">Удалить</button></div>
  <template v-if="!expanded">
   <PropertyForm :node="node" :available-width-mm="availableWidthMm" :read-only="readOnly" @change="apply" @preview="preview"/>
   <details class="raw-editor" :open="rawOpen" @toggle="rawOpen=$event.target.open"><summary>JSON выбранного узла (все свойства)</summary><textarea v-model="jsonText" :disabled="readOnly" spellcheck="false" rows="12" class="code-input"/><p v-if="jsonError" class="error">{{jsonError}}</p><button v-if="!readOnly" class="mini primary" @click="saveJson">Применить JSON</button></details>
  </template>
  <div v-else class="muted small padded">Редактор открыт в отдельном окне. Изменения сразу применяются к черновику.</div>
  <div v-if="canAppend&&!readOnly" class="section-add"><button v-for="kind in ['paragraph','table','container','if','for']" :key="kind" class="mini" @click="emit('append',kind)">+ {{kind}}</button></div>
  <Teleport to="body">
   <div v-if="expanded" class="property-modal-backdrop" @click.self="expanded=false">
    <section class="property-modal" role="dialog" aria-modal="true" :aria-label="'Свойства: '+nodeTitle">
     <header class="property-modal-header"><div><strong>Property Editor · {{nodeTitle}}</strong><div class="muted small">{{path.join(' / ')}} · изменения применяются к локальному черновику</div></div><button class="btn" @click="expanded=false">Закрыть ✕</button></header>
     <div class="property-modal-body"><PropertyForm :node="node" :available-width-mm="availableWidthMm" :read-only="readOnly" @change="apply" @preview="preview"/><details class="raw-editor" :open="rawOpen" @toggle="rawOpen=$event.target.open"><summary>JSON выбранного узла (все свойства)</summary><textarea v-model="jsonText" :disabled="readOnly" spellcheck="false" rows="17" class="code-input"/><p v-if="jsonError" class="error">{{jsonError}}</p><button v-if="!readOnly" class="mini primary" @click="saveJson">Применить JSON</button></details></div>
    </section>
   </div>
  </Teleport>
 </div>
 <div v-else class="muted padded">Выберите Unit в дереве документа.</div>
</template>
