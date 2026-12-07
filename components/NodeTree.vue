<script setup>
import { labelNode } from '../lib/model.mjs'
const props=defineProps({node:{type:Object,required:true},path:{type:Array,required:true},selected:{type:Array,required:true},depth:{type:Number,default:0}})
const emit=defineEmits(['select'])
const active=computed(()=>JSON.stringify(props.path)===JSON.stringify(props.selected))
const groups=computed(()=>{
 const n=props.node
 const arrays=[]
 for(const key of ['children','rows','cells','body','else','branches']){
  if(Array.isArray(n[key]))arrays.push({name:key,path:[...props.path,key],items:n[key]})
 }
 return arrays
})
</script>
<template>
 <div class="tree-node">
  <button class="tree-item" :class="{selected:active}" :style="{paddingLeft: `${8+depth*12}px`}" @click="emit('select',path)">
   <span class="node-symbol">{{ node.type === 'paragraph' ? '¶' : node.type === 'table' ? '▦' : node.type === 'if' ? '◇' : node.type === 'for' ? '↻' : node.type === 'image' ? '▧' : '▣' }}</span>
   <span class="clip">{{ labelNode(node) }}</span>
  </button>
  <template v-for="group in groups" :key="group.name">
   <div v-if="group.items.length" class="group-title" :style="{paddingLeft:`${12+(depth+1)*12}px`}">{{group.name}}</div>
   <template v-for="(child,index) in group.items" :key="`${group.name}-${index}`">
    <NodeTree v-if="child && typeof child.type==='string'" :node="child" :path="[...group.path,index]" :selected="selected" :depth="depth+1" @select="emit('select',$event)"/>
    <div v-else class="group-shell">
     <button class="shell-item" :style="{paddingLeft:`${12+(depth+1)*12}px`}" @click="emit('select',[...group.path,index])">{{group.name}} {{index+1}}</button>
     <template v-for="key in ['children','cells','rows','body','else']" :key="key">
      <template v-if="Array.isArray(child?.[key])">
       <template v-for="(nested,j) in child[key]" :key="j">
        <NodeTree v-if="nested?.type" :node="nested" :path="[...group.path,index,key,j]" :selected="selected" :depth="depth+2" @select="emit('select',$event)"/>
        <div v-else class="group-shell">
         <button class="shell-item" :style="{paddingLeft:`${12+(depth+2)*12}px`}" @click="emit('select',[...group.path,index,key,j])">{{key}} {{j+1}}</button>
         <NodeTree v-for="(content,k) in (nested?.children||[])" :key="k" :node="content" :path="[...group.path,index,key,j,'children',k]" :selected="selected" :depth="depth+3" @select="emit('select',$event)"/>
        </div>
       </template>
      </template>
     </template>
    </div>
   </template>
  </template>
 </div>
</template>
