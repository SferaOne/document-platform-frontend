<script setup>
import {getAt} from '../lib/model.mjs'
import {samePath,unitKind,displayName,getChildSlots} from '../lib/units.mjs'
const props=defineProps({root:{type:Object,required:true},path:{type:Array,required:true},selected:{type:Array,required:true},readOnly:Boolean,depth:{type:Number,default:0},dragPath:{type:Array,default:null}})
const emit=defineEmits(['select','insert','transfer','drag-start','drag-end'])
const unit=computed(()=>getAt(props.root,props.path))
const slots=computed(()=>getChildSlots(props.root,props.path))
const folded=ref(false)
const collapsed=computed(()=>folded.value)
const canDrag=computed(()=>!props.readOnly && props.path.length>1 && typeof props.path.at(-1)==='number')
const dropTarget=ref('')
function start(e){if(!canDrag.value)return;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',JSON.stringify(props.path));emit('drag-start',props.path)}
function end(){emit('drag-end')}
function receive(e,slotPath,index){if(props.readOnly)return;e.preventDefault();e.stopPropagation();dropTarget.value='';emit('transfer',{slotPath,index})}
function dragOver(e,key){if(props.readOnly)return;e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move';dropTarget.value=key}
const simpleLabel=computed(()=>{const n=unit.value;return n?.type==='paragraph'?String((n.content||[]).map(x=>x.value??'').join('')).slice(0,36):n?.type==='include'?n.ref:n?.type==='for'?n.each:n?.type==='if'?n.branches?.[0]?.test:''})
</script>
<template>
 <div class="unit-tree">
  <div class="unit-tree-line" :class="{selected:samePath(selected,path)}" :style="{paddingLeft:`${8+depth*11}px`}">
   <button v-if="slots.length" class="collapse" @click="folded=!folded">{{collapsed?'▸':'▾'}}</button><span v-else class="collapse"></span>
   <button class="unit-tree-label" :draggable="canDrag" @dragstart="start" @dragend="end" @click="emit('select',path)"><b>{{displayName(unit)}}</b><small>{{simpleLabel}}</small></button>
  </div>
  <template v-if="!collapsed" v-for="slot in slots" :key="slot.path.join('/')">
   <div class="tree-slot-title" :style="{paddingLeft:`${23+depth*11}px`}">{{slot.label}} <span class="muted">{{getAt(root,slot.path)?.length||0}}</span></div>
   <template v-for="(child,i) in (getAt(root,slot.path)||[])" :key="`${slot.path.join('/')}:${i}`">
    <div class="tree-drop-line" :class="{target:dropTarget===`${slot.path.join('/')}:${i}`}" @dragover="dragOver($event,`${slot.path.join('/')}:${i}`)" @dragleave="dropTarget=''" @drop="receive($event,slot.path,i)"></div>
    <UnitTree :root="root" :path="[...slot.path,i]" :selected="selected" :read-only="readOnly" :depth="depth+1" :drag-path="dragPath" @select="emit('select',$event)" @insert="emit('insert',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')"/>
   </template>
   <div class="tree-drop-line tail" :class="{target:dropTarget===slot.path.join('/')+':end'}" @dragover="dragOver($event,slot.path.join('/')+':end')" @dragleave="dropTarget=''" @drop="receive($event,slot.path,(getAt(root,slot.path)||[]).length)"></div>
   <button v-if="!readOnly" class="slot-add" :style="{marginLeft:`${27+(depth+1)*11}px`}" @click="emit('insert',{slotPath:slot.path,index:(getAt(root,slot.path)||[]).length})">+ Добавить в {{slot.label.toLowerCase()}}</button>
  </template>
 </div>
</template>
