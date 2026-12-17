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
const openUnitActions=inject('canvas-unit-actions')
function showActions(event){
 select(event)
 const actions=[{label:collapsed.value?'Развернуть Unit':'Свернуть Unit',run:()=>{collapsed.value=!collapsed.value}}]
 if(dragEnabled.value){
  const index=props.path.at(-1), siblings=getAt(props.root,props.path.slice(0,-1))
  actions.push(
   {label:'Переместить выше',disabled:index===0,run:()=>emit('reorder',{path:props.path,delta:-1})},
   {label:'Переместить ниже',disabled:index===siblings.length-1,run:()=>emit('reorder',{path:props.path,delta:1})},
   {label:'Удалить Unit',danger:true,run:()=>emit('delete-unit',props.path)}
  )
 }
 openUnitActions(event.currentTarget, actions)
}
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
function over(e,key){if(props.readOnly)return;e.stopPropagation();e.preventDefault();e.dataTransfer.dropEffect=paletteDrag(e)?'copy':'move';dropKey.value=key}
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
const unitText=computed(()=>(node.value.content||[]).map(run=>{
 const text=run.value ?? (run.field ? '{{ ' + run.field + ' }}' : '')
 const parts=String(text).split(/(\{\{[\s\S]*?\}\})/).filter(Boolean).map(part=>{
  if(!part.startsWith('{{')||!part.endsWith('}}'))return {text:part}
  const expression=part.slice(2,-2).replace(/^[-+]|[-+]$/g,'').trim()
  const label=/^(?:[\w]+\.)+[\w]+$/.test(expression)?expression.split('.').at(-1):expression
  return {text:label,expression:part}
 })
 return {style:htmlStyle(run.style),parts}
}))
const imageMode=computed(()=>node.value.format?.placement?.mode||'inline')
const imageAnchor=computed(()=>node.value.format?.placement?.anchor||'cell')
const imageLayer=computed(()=>node.value.format?.placement?.layer||'front')
const imageSourceLabel=computed(()=>{
 const src=node.value.src||''
 return src.startsWith('data:image/')?'Встроенное изображение':src||'Источник не задан'
})
const imagePlacementLabel=computed(()=>imageMode.value==='overlay'
 ? `${imageLayer.value==='front'?'Перед текстом':'За текстом'}${fmt.value.placement?.zIndex===undefined?'':` · ${fmt.value.placement.zIndex}`}`
 : imageMode.value==='floating'?'Обтекание':'')
const unitName=computed(()=>displayName(node.value))
const unitDescription=computed(()=>collapsed.value?`Свёрнуто${childCount.value?` · ${childCount.value}`:''}`:firstLabel.value)
function slotLabel(slot){
 return `Добавить в ${slot.label}`
}
const browserImageSrc=computed(()=>{
 const key=node.value.src||''
 const src=props.root.assets?.[key.replace(/^asset:/,'')]||key
 return /^(https?:\/\/|data:image\/(png|jpeg);base64,)/i.test(src)?src:null
})
const firstLabel=computed(()=>{if(kind.value==='for')return `${node.value.as||'item'} in ${node.value.each||'…'}`;if(kind.value==='include')return node.value.ref||'Не задан фрагмент';return ''})
</script>
<template>
 <div class="visual-unit" :class="[`u-${kind}`,{'unit-selected':samePath(selected,path),'unit-is-collapsed':collapsed}]" :style="[(['container','image','table'].includes(kind)?visualDimensions:{}),tablePreviewStyle]" @click="select">
  <div class="unit-bar" :draggable="dragEnabled" @dragstart="start" @dragend="stop">
   <span v-if="dragEnabled" class="unit-grip" title="Перетащить Unit" aria-hidden="true">⠿</span>
   <div class="unit-identity" :title="[unitName,unitDescription].filter(Boolean).join(' · ')">
    <strong class="unit-label">{{unitName}}</strong>
    <small v-if="unitDescription" class="unit-subtitle">{{unitDescription}}</small>
   </div>
   <button type="button" class="unit-more" :title="`Действия · ${unitName}`" :aria-label="`Действия · ${unitName}`"
    aria-haspopup="true" aria-controls="canvas-unit-actions" aria-expanded="false"
    @pointerdown.stop @mousedown.stop @click="showActions">⋯</button>
  </div>
  <p v-if="!collapsed && kind==='paragraph'" class="render-paragraph"
   :style="{textAlign:fmt.align||'left',marginTop:`${fmt.spaceBeforeMm||0}mm`,marginBottom:`${fmt.spaceAfterMm||0}mm`,textIndent:`${fmt.firstLineIndentMm||0}mm`}">
   <span v-for="(run,i) in unitText" :key="i" :style="run.style"><template v-for="(part,j) in run.parts" :key="j"><span v-if="part.expression" class="canvas-field" :title="part.expression">{{part.text}}</span><template v-else>{{part.text}}</template></template></span>
   <span v-if="!unitText.length" class="muted">Пустой абзац</span>
  </p>
  <div v-else-if="!collapsed && kind==='image'" class="image-unit">
   <img v-if="browserImageSrc" :key="browserImageSrc" :src="browserImageSrc" alt="" class="image-unit-preview" loading="lazy" @error="e=>e.target.style.display='none'"/>
   <div v-else class="image-placeholder" aria-hidden="true">▧</div>
   <div class="image-unit-caption">
    <small class="image-unit-source" :title="imageSourceLabel">{{imageSourceLabel}}</small>
    <small v-if="imagePlacementLabel" :title="`${imagePlacementLabel} · ${imageAnchor}`">{{imagePlacementLabel}}</small>
   </div>
  </div>
  <div v-else-if="!collapsed && kind==='list'" class="list-unit">
   <component :is="node.kind==='ordered'?'ol':'ul'" v-if="node.items?.length">
    <li v-for="(item,i) in node.items" :key="i">{{typeof item==='string'?item:(item?.value||item?.content?.map(r=>r.value||'').join('')||JSON.stringify(item))}}</li>
   </component>
   <small v-else class="unit-empty">Пустой список</small>
  </div>
  <div v-if="canResize && !collapsed" class="resize-edge resize-right" title="Изменить ширину" @pointerdown.stop.prevent="beginResize($event,'widthMm')"></div>
 <div v-if="canResize && !collapsed && kind!=='table'" class="resize-edge resize-bottom" title="Изменить высоту" @pointerdown.stop.prevent="beginResize($event,'heightMm')"></div>
 <div v-if="resizeState" class="resize-hint">{{resizeHint}}</div>
 <div v-if="slots.length" v-show="!collapsed" class="unit-slots" :class="{'unit-horizontal':kind==='container'&&fmt.direction==='horizontal','unit-table-grid':kind==='table'}">
   <div v-for="slot in slots" :key="slot.path.join('/')" class="visual-slot" :style="kind==='row'?rowGridStyle:{}" :class="{'slot-row':kind==='row','slot-table-rows':kind==='table','slot-branch':kind==='if'}">
    <div v-if="kind==='if'" class="slot-heading" :title="slot.label">{{slot.label}}</div>
    <template v-for="(child,i) in (getAt(root,slot.path)||[])" :key="`${slot.path.join('/')}:${i}`">
     <!-- A row owns ONE `cells` slot; its children must be rendered as columns,
          not as vertical children of that slot. DnD markers remain inside each track. -->
     <div v-if="kind==='row'" class="table-cell-track" :style="cellSpanStyle(child)">
      <div v-if="!readOnly" class="unit-drop" :class="{highlight:dropKey===`${slot.path.join('/')}:${i}`}" @dragover="over($event,`${slot.path.join('/')}:${i}`)" @dragleave="dropKey=''" @drop="accept($event,slot.path,i)"></div>
      <VisualUnit :root="root" :path="[...slot.path,i]" :selected="selected" :read-only="readOnly" :armed-kind="armedKind" :zoom="zoom" :depth="depth+1" @select="emit('select',$event)" @insert="emit('insert',$event)" @insert-kind="emit('insert-kind',$event)" @resize="emit('resize',$event)" @reorder="emit('reorder',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')" @delete-unit="emit('delete-unit',$event)"/>
     </div>
     <template v-else>
      <div v-if="!readOnly" class="unit-drop" :class="{highlight:dropKey===`${slot.path.join('/')}:${i}`}" @dragover="over($event,`${slot.path.join('/')}:${i}`)" @dragleave="dropKey=''" @drop="accept($event,slot.path,i)"></div>
      <VisualUnit :root="root" :path="[...slot.path,i]" :selected="selected" :read-only="readOnly" :armed-kind="armedKind" :zoom="zoom" :depth="depth+1" @select="emit('select',$event)" @insert="emit('insert',$event)" @insert-kind="emit('insert-kind',$event)" @resize="emit('resize',$event)" @reorder="emit('reorder',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')" @delete-unit="emit('delete-unit',$event)"/>
     </template>
    </template>
    <div v-if="!readOnly" class="unit-drop final" :class="{highlight:dropKey===slot.path.join('/')+':end'}"
     @dragover="over($event,slot.path.join('/')+':end')" @dragleave="dropKey=''" @drop="accept($event,slot.path,(getAt(root,slot.path)||[]).length)">
     <button type="button" class="visual-add" :title="slotLabel(slot)" :aria-label="slotLabel(slot)"
      @click.stop="chooseInsert($event,slot.path,(getAt(root,slot.path)||[]).length)">
      <span aria-hidden="true">+</span><span v-if="!getAt(root,slot.path)?.length && kind!=='if'" class="visual-add-label">{{slot.label}}</span>
     </button>
    </div>
   </div>
  </div>
 </div>
</template>
