<script setup>
import {getAt} from '../lib/model.mjs'
import {samePath,unitKind,displayName,getChildSlots} from '../lib/units.mjs'
import {PALETTE_MIME} from '../lib/palette.mjs'
import {enclosingTable,columnGridStyle,spanColumns,resolvedColumns,tableWidthMode,tableWidthMm,availableWidthForNode} from '../lib/table-layout.mjs'
import {pointerMm,sizeFromPixels} from '../lib/resize-pointer.mjs'
const props=defineProps({root:{type:Object,required:true},path:{type:Array,required:true},selected:{type:Array,required:true},readOnly:Boolean,depth:{type:Number,default:0},armedKind:{type:String,default:''},zoom:{type:Number,default:100}})
const emit=defineEmits(['select','insert','insert-kind','resize','reorder','transfer','drag-start','drag-end','delete-unit'])
const node=computed(()=>getAt(props.root,props.path)||{})
const kind=computed(()=>unitKind(node.value))
const slots=computed(()=>getChildSlots(props.root,props.path))
const dragEnabled=computed(()=>!props.readOnly&&props.path.length>1&&Number.isInteger(props.path.at(-1)))
const dropKey=ref('')
// Presentation-only state: never written to JSON Layout or PostgreSQL.
const collapsed=ref(false)
const childCount=computed(()=>slots.value.reduce((sum,slot)=>sum+(getAt(props.root,slot.path)?.length||0),0))
function toggleCollapse(event){event.stopPropagation();collapsed.value=!collapsed.value}
function requestDelete(event){event.stopPropagation();emit('delete-unit',props.path)}
function start(e){if(!dragEnabled.value)return;e.stopPropagation();e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',JSON.stringify(props.path));emit('drag-start',props.path)}
function stop(e){e.stopPropagation();emit('drag-end')}
function paletteDrag(e){return e.dataTransfer?.types?.includes(PALETTE_MIME)}
function accept(e,slotPath,index){
 if(props.readOnly)return
 e.stopPropagation();e.preventDefault();dropKey.value=''
 if(paletteDrag(e)){
  const kind=e.dataTransfer.getData(PALETTE_MIME)
  if(kind)emit('insert-kind',{slotPath,index,kind})
 }else emit('transfer',{slotPath,index})
}
function chooseInsert(e,slotPath,index){e.stopPropagation();if(props.armedKind)emit('insert-kind',{slotPath,index,kind:props.armedKind});else emit('insert',{slotPath,index})}
function over(e,key){if(props.readOnly)return;e.stopPropagation();e.preventDefault();e.dataTransfer.dropEffect='move';dropKey.value=key}
function select(e){e.stopPropagation();emit('select',props.path)}
function htmlStyle(s={}){return {fontFamily:s.fontFamily||undefined,fontSize:`${s.fontSizePt||10}pt`,fontWeight:s.bold?'bold':'normal',fontStyle:s.italic?'italic':'normal',textDecoration:[s.underline?'underline':'',s.strikeThrough?'line-through':''].filter(Boolean).join(' ')||undefined,color:s.color||undefined}}
const fmt=computed(()=>node.value.format||{})
const widthAvailable=computed(()=>availableWidthForNode(props.root,props.path))
const effectiveTableColumns=computed(()=>{
 if(kind.value!=='table')return []
 try{return resolvedColumns(node.value,widthAvailable.value)}catch{return []}
})
const dimensions=computed(()=>{
 const f=fmt.value,k=kind.value,n=node.value
 const width=k==='table'?(tableWidthMode(n)==='fill'?widthAvailable.value:tableWidthMm(n)||widthAvailable.value):f.widthMm
 return {width:Number(width)>0?`${Number(width)*2.7}px`:undefined,minHeight:Number(f.heightMm)>0?`${Number(f.heightMm)*2.7}px`:undefined}
})
const liveDimensions=ref({})
const visualDimensions=computed(()=>({...dimensions.value,...liveDimensions.value}))
const tableAlign=computed(()=>kind.value==='table'?(fmt.value.align||'left'):'left')
const tablePreviewStyle=computed(()=>{
 if(kind.value!=='table'||tableWidthMode(node.value)==='fill')return {}
 const align=tableAlign.value
 return {marginLeft:align==='center'||align==='right'?'auto':'0',marginRight:align==='center'?'auto':'0'}
})
const enclosingCols=computed(()=>{
 const table=enclosingTable(props.root,props.path)
 if(!table)return []
 try{return resolvedColumns(table,widthAvailable.value)}catch{return []}
})
const rowGridStyle=computed(()=>kind.value==='row'?columnGridStyle(enclosingCols.value,Math.max(1,enclosingCols.value.length)): {})
function cellSpanStyle(child){return {gridColumn:`span ${Math.min(spanColumns(child),Math.max(1,enclosingCols.value.length))}`}}
const canResize=computed(()=>!props.readOnly&&['container','image','table'].includes(kind.value))
const resizeState=ref(null)
const resizeHint=ref('')
function cleanupResize(){
 window.removeEventListener('pointermove',resizing)
 window.removeEventListener('pointerup',endResize)
 window.removeEventListener('pointercancel',cancelResize)
}
function beginResize(event,axis){
 if(!canResize.value|| (kind.value==='table'&&axis==='heightMm'))return
 event.preventDefault();event.stopPropagation()
 const element=event.currentTarget.parentElement
 const measured=element.getBoundingClientRect()
 const effective=axis==='widthMm'?(kind.value==='table'?tableWidthMode(node.value)==='fill'?widthAvailable.value:tableWidthMm(node.value):Number(fmt.value.widthMm)) : Number(fmt.value.heightMm)
 const measuredMm=sizeFromPixels(axis==='widthMm'?measured.width:measured.height,props.zoom)
 const base=Number(effective)>0?Number(effective):Math.max(5,measuredMm)
 const limit=axis==='widthMm'?Math.min(1000,Math.max(5,widthAvailable.value)):1000
 resizeState.value={pointerId:event.pointerId,handle:event.currentTarget,axis,start:event.clientX,startY:event.clientY,base,current:base,limit}
 resizeHint.value=`${Math.round(base*2)/2} мм`
 try{event.currentTarget.setPointerCapture(event.pointerId)}catch{}
 emit('select',props.path)
 window.addEventListener('pointermove',resizing)
 window.addEventListener('pointerup',endResize)
 window.addEventListener('pointercancel',cancelResize)
}
function resizing(event){
 const state=resizeState.value
 if(!state||event.pointerId!==state.pointerId)return
 if(event.cancelable)event.preventDefault()
 const pos=state.axis==='widthMm'?event.clientX:event.clientY
 const start=state.axis==='widthMm'?state.start:state.startY
 const current=pointerMm(state.base,start,pos,props.zoom,state.limit)
 state.current=current
 resizeHint.value=`${current} мм`
 liveDimensions.value=state.axis==='widthMm'?{width:`${current*2.7}px`}:{minHeight:`${current*2.7}px`}
}
function endResize(event){
 const state=resizeState.value
 if(!state||event.pointerId!==state.pointerId)return
 resizing(event)
 cleanupResize()
 try{state.handle.releasePointerCapture(state.pointerId)}catch{}
 resizeState.value=null
 liveDimensions.value={}
 resizeHint.value=''
 if(Math.abs(state.current-state.base)>=0.5)emit('resize',{path:[...props.path],axis:state.axis,mm:state.current})
}
function cancelResize(){
 const state=resizeState.value
 cleanupResize()
 try{state?.handle.releasePointerCapture(state.pointerId)}catch{}
 resizeState.value=null;liveDimensions.value={};resizeHint.value=''
}
onBeforeUnmount(()=>{if(import.meta.client)cancelResize()})
const unitText=computed(()=>node.value.content||[])
// Keep Jinja delimiters out of Vue template interpolations: nested {{ }}
// inside a Vue moustache expression confuses the Vue template parser.
function displayRun(run){
  if(run?.value !== undefined && run?.value !== null) return String(run.value)
  return run?.field ? '{' + '{ ' + run.field + ' }' + '}' : ''
}
const imageMode=computed(()=>node.value.format?.placement?.mode||'inline')
const imageAnchor=computed(()=>node.value.format?.placement?.anchor||'cell')
const imageLayer=computed(()=>node.value.format?.placement?.layer||'front')
const browserImageSrc=computed(()=>{
 const src=node.value.src||''
 return /^(https?:\/\/|data:image\/(png|jpeg);base64,)/i.test(src)?src:null
})
const firstLabel=computed(()=>{if(kind.value==='for')return `${node.value.as||'item'} in ${node.value.each||'…'}`;if(kind.value==='include')return node.value.ref||'Не задан фрагмент';return ''})
</script>
<template>
 <div class="visual-unit" :class="[`u-${kind}`,{'unit-selected':samePath(selected,path)}]" :style="[(['container','image','table'].includes(kind)?visualDimensions:{}),tablePreviewStyle]" @click="select">
  <div class="unit-bar" :draggable="dragEnabled" @dragstart="start" @dragend="stop">
   <span class="unit-grip" title="Перетащить Unit">⠿</span>
   <div class="unit-identity">
    <strong class="unit-label">{{displayName(node)}}</strong>
    <small v-if="firstLabel" class="unit-subtitle">{{firstLabel}}</small>
   </div>
   <span class="unit-type">{{kind}}</span>
   <div class="unit-actions" @pointerdown.stop @mousedown.stop>
    <template v-if="!readOnly && dragEnabled">
     <button type="button" class="unit-move-button" title="Переместить выше" aria-label="Переместить выше" @click.stop="emit('reorder',{path,delta:-1})">↑</button>
     <button type="button" class="unit-move-button" title="Переместить ниже" aria-label="Переместить ниже" @click.stop="emit('reorder',{path,delta:1})">↓</button>
    </template>
    <button type="button" class="unit-action-button" :title="collapsed?'Развернуть Unit':'Свернуть Unit'" :aria-label="collapsed?'Развернуть Unit':'Свернуть Unit'" :aria-expanded="!collapsed" @click="toggleCollapse">{{collapsed?'▸':'▾'}}</button>
    <button v-if="!readOnly && dragEnabled" type="button" class="unit-action-button unit-delete-button" title="Удалить Unit (с подтверждением)" aria-label="Удалить Unit" @click="requestDelete">✕</button>
   </div>
  </div>
  <div v-if="collapsed" class="unit-collapsed-summary" @click.stop="select">Свернуто<span v-if="childCount"> · {{childCount}} вложенных элементов</span></div>
  <p v-if="!collapsed && kind==='paragraph'" class="render-paragraph" :style="{textAlign:fmt.align||'left',marginTop:`${fmt.spaceBeforeMm||0}mm`,marginBottom:`${fmt.spaceAfterMm||0}mm`,textIndent:`${fmt.firstLineIndentMm||0}mm`}"><span v-for="(run,i) in unitText" :key="i" :style="htmlStyle(run.style)">{{displayRun(run)}}</span><span v-if="!unitText.length" class="muted">Пустой абзац</span></p>
  <div v-else-if="!collapsed && kind==='image'" class="image-unit">
   <img v-if="browserImageSrc" :src="browserImageSrc" alt="Изображение Unit" class="image-unit-preview" loading="lazy" @error="e=>e.target.style.display='none'"/>
   <div v-else class="image-placeholder">▧</div>
   <small class="image-unit-source">{{node.src||'Источник изображения не задан'}}</small>
   <div class="image-placement-badges"><span>{{imageMode}}</span><span v-if="imageMode!=='inline'">{{imageAnchor}}</span><span v-if="imageMode!=='inline'">{{imageLayer==='front'?'Перед текстом':'За текстом'}}</span></div>
  </div>
  <div v-else-if="!collapsed && kind==='include'" class="special-unit">↳ Подключаемый фрагмент · {{node.ref||'не указан'}}<small>Содержимое загружается сервером при resolve</small></div>
  <div v-else-if="!collapsed && kind==='list'" class="list-unit"><div class="slot-heading">Список · {{node.items?.length||0}} элементов</div><component :is="node.kind==='ordered'?'ol':'ul'"><li v-for="(item,i) in (node.items||[])" :key="i">{{typeof item==='string'?item:(item?.value||item?.content?.map(r=>r.value||'').join('')||JSON.stringify(item))}}</li></component></div>
  <div v-if="canResize && !collapsed" class="resize-edge resize-right" title="Изменить ширину" @pointerdown.stop.prevent="beginResize($event,'widthMm')"></div>
 <div v-if="canResize && !collapsed && kind!=='table'" class="resize-edge resize-bottom" title="Изменить высоту" @pointerdown.stop.prevent="beginResize($event,'heightMm')"></div>
 <div v-if="resizeState" class="resize-hint">{{resizeHint}}</div>
 <div v-if="slots.length" v-show="!collapsed" class="unit-slots" :class="{'unit-horizontal':kind==='container'&&fmt.direction==='horizontal','unit-table-grid':kind==='table'}">
   <div v-for="slot in slots" :key="slot.path.join('/')" class="visual-slot" :style="kind==='row'?rowGridStyle:{}" :class="{'slot-row':kind==='row','slot-table-rows':kind==='table','slot-branch':kind==='if'}">
    <div v-if="kind==='if'||kind==='for'||kind==='table'||kind==='row'||kind==='cell'" class="slot-heading">{{slot.label}}</div>
    <template v-for="(child,i) in (getAt(root,slot.path)||[])" :key="`${slot.path.join('/')}:${i}`">
     <!-- A row owns ONE `cells` slot; its children must be rendered as columns,
          not as vertical children of that slot. DnD markers remain inside each track. -->
     <div v-if="kind==='row'" class="table-cell-track" :style="cellSpanStyle(child)">
      <div class="unit-drop" :class="{highlight:dropKey===`${slot.path.join('/')}:${i}`}" @dragover="over($event,`${slot.path.join('/')}:${i}`)" @dragleave="dropKey=''" @drop="accept($event,slot.path,i)"></div>
      <VisualUnit :root="root" :path="[...slot.path,i]" :selected="selected" :read-only="readOnly" :armed-kind="armedKind" :zoom="zoom" :depth="depth+1" @select="emit('select',$event)" @insert="emit('insert',$event)" @insert-kind="emit('insert-kind',$event)" @resize="emit('resize',$event)" @reorder="emit('reorder',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')" @delete-unit="emit('delete-unit',$event)"/>
     </div>
     <template v-else>
      <div class="unit-drop" :class="{highlight:dropKey===`${slot.path.join('/')}:${i}`}" @dragover="over($event,`${slot.path.join('/')}:${i}`)" @dragleave="dropKey=''" @drop="accept($event,slot.path,i)"></div>
      <VisualUnit :root="root" :path="[...slot.path,i]" :selected="selected" :read-only="readOnly" :armed-kind="armedKind" :zoom="zoom" :depth="depth+1" @select="emit('select',$event)" @insert="emit('insert',$event)" @insert-kind="emit('insert-kind',$event)" @resize="emit('resize',$event)" @reorder="emit('reorder',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')" @delete-unit="emit('delete-unit',$event)"/>
     </template>
    </template>
    <div class="unit-drop final" :class="{highlight:dropKey===slot.path.join('/')+':end'}" @dragover="over($event,slot.path.join('/')+':end')" @dragleave="dropKey=''" @drop="accept($event,slot.path,(getAt(root,slot.path)||[]).length)"></div>
    <button v-if="!readOnly" class="visual-add" @click.stop="chooseInsert($event,slot.path,(getAt(root,slot.path)||[]).length)">+ {{slot.label}}</button>
   </div>
  </div>
 </div>
</template>
