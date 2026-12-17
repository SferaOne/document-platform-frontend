<script setup>
import {printableWidth} from '../lib/model.mjs'
const props=defineProps({payload:{type:Object,required:true},selected:{type:Array,required:true},readOnly:Boolean,zoom:{type:Number,default:100},armedKind:{type:String,default:''},dragActive:Boolean})
const emit=defineEmits(['select','insert','insert-kind','resize','reorder','transfer','drag-start','drag-end','delete-unit'])
const unitActions=ref(null)
provide('canvas-unit-actions', (button, actions)=>unitActions.value.open(button, actions))
const canvas=computed(()=>props.payload.canvas||{})
const dimensions=computed(()=>{const d={A4:[210,297],A3:[297,420],Letter:[215.9,279.4]};let [w,h]=d[canvas.value.size]||d.A4;return canvas.value.orientation==='landscape'?[h,w]:[w,h]})
const paperFrameStyle=computed(()=>({width:`${dimensions.value[0]*2.7*props.zoom/100}px`,minHeight:`${dimensions.value[1]*2.7*props.zoom/100}px`}))
const paperScaleStyle=computed(()=>({zoom:props.zoom/100}))
const paperStyle=computed(()=>{const d={A4:[210,297],A3:[297,420],Letter:[215.9,279.4]};let [w,h]=d[canvas.value.size]||d.A4;if(canvas.value.orientation==='landscape')[w,h]=[h,w];const m=canvas.value.margins||{};return {width:`${w*2.7}px`,minHeight:`${h*2.7}px`,padding:`${(m.topMm??15)*2.7}px ${(m.rightMm??15)*2.7}px ${(m.bottomMm??15)*2.7}px ${(m.leftMm??15)*2.7}px`}})
</script>
<template>
 <div class="canvas-shell" :class="{'canvas-drag-active':dragActive}"><div class="canvas-meta">{{canvas.size||'A4'}} · {{canvas.orientation==='landscape'?'Альбомная':'Книжная'}} · Полезная ширина {{printableWidth(canvas).toFixed(1)}} мм</div>
  <div class="paper-frame" :style="paperFrameStyle"><div class="paper" :style="[paperStyle,paperScaleStyle]"><VisualUnit v-if="payload.layout" :root="payload" :path="['layout']" :selected="selected" :read-only="readOnly" :armed-kind="armedKind" :zoom="zoom" @select="emit('select',$event)" @insert="emit('insert',$event)" @insert-kind="emit('insert-kind',$event)" @resize="emit('resize',$event)" @reorder="emit('reorder',$event)" @transfer="emit('transfer',$event)" @drag-start="emit('drag-start',$event)" @drag-end="emit('drag-end')" @delete-unit="emit('delete-unit',$event)"/>
  </div></div>
  <CanvasUnitActions ref="unitActions"/>
 </div>
</template>
