<script setup>
import {PALETTE_GROUPS,PALETTE_MIME} from '../lib/palette.mjs'
const props=defineProps({armedKind:{type:String,default:''},readOnly:Boolean})
const emit=defineEmits(['choose','insert','drag-state'])
function start(event,kind){
 if(props.readOnly){event.preventDefault();return}
 event.dataTransfer.effectAllowed='copy'
 event.dataTransfer.setData(PALETTE_MIME,kind)
 event.dataTransfer.setData('text/plain',`unit:${kind}`)
 emit('drag-state', true)
}
</script>
<template>
 <div class="unit-palette" role="toolbar" aria-label="Палитра компонентов документа">
  <section v-for="group in PALETTE_GROUPS" :key="group.id" class="palette-group" :aria-label="group.title">
   <div class="palette-group-caption"><span>{{group.title}}</span></div>
   <div class="palette-group-tools">
    <button v-for="[kind,label,symbol] in group.items" :key="kind" type="button"
     :disabled="readOnly" :class="['palette-unit',{armed:armedKind===kind}]"
     :title="`${label} — выбрать; двойной щелчок — вставить; перетащить — расположить на странице`"
     :aria-label="label" :aria-pressed="armedKind===kind"
     :draggable="!readOnly" @click="emit('choose',kind)" @dblclick="emit('insert',kind)" @dragstart="start($event,kind)" @dragend="emit('drag-state',false)">
     <span class="palette-symbol" aria-hidden="true">{{symbol}}</span>
     <span class="palette-unit-name">{{label}}</span>
    </button>
   </div>
  </section>
  <span class="palette-hint">Щелчок — выбрать · двойной щелчок — вставить · перетаскивание — разместить</span>
 </div>
</template>
