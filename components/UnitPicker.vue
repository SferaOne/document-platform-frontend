<script setup>
const props=defineProps({visible:Boolean,kinds:{type:Array,default:()=>[]},title:{type:String,default:'Добавить элемент'}})
const emit=defineEmits(['choose','close'])
const names={paragraph:'Абзац',container:'Контейнер',section:'Раздел',table:'Таблица',image:'Изображение',list:'Список',if:'Условие IF',for:'Цикл FOR',include:'Include',row:'Строка таблицы',cell:'Ячейка'}
const descriptions={paragraph:'Текст и inline-поля',container:'Группа элементов',section:'Раздел',table:'Строки и колонки',image:'Ресурс изображения',list:'Список',if:'Ветви if / else',for:'Повторение содержимого',include:'Внешний фрагмент',row:'Новая строка',cell:'Ячейка с содержимым'}
</script>
<template><div v-if="visible" class="unit-picker-backdrop" @click.self="emit('close')"><section class="unit-picker"><header><h2>{{title}}</h2><button class="mini" @click="emit('close')">Закрыть ×</button></header><div class="unit-picker-grid"><button v-for="kind in kinds" :key="kind" class="unit-choice" @click="emit('choose',kind)"><b>{{names[kind]||kind}}</b><small>{{descriptions[kind]||''}}</small></button></div><p class="muted small">Добавление не требует drag-and-drop. Элемент вставляется в выбранный слот.</p></section></div></template>
