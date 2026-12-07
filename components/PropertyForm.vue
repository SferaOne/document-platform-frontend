<script setup>
import {copy} from '../lib/model.mjs'
import {tableWidthMm,scaleColumns,resolvedColumns,tableWidthMode,tableColumnCount} from '../lib/table-layout.mjs'
import {propertyGroups,readProperty,setProperty,parseNumbers,updateRun,addRun,removeRun,textStyle} from '../lib/property-editor.mjs'
const props=defineProps({node:{type:Object,required:true},readOnly:{type:Boolean,default:false},availableWidthMm:{type:Number,default:0}})
const emit=defineEmits(['change'])
const groups=computed(()=>propertyGroups(props.node))
const tableMode=computed(()=>tableWidthMode(props.node))
const effectiveColumns=computed(()=>{try{return resolvedColumns(props.node,props.availableWidthMm||180)}catch{return []}})
const tableWidth=computed(()=>tableMode.value==='fill'?props.availableWidthMm:tableWidthMm(props.node)||effectiveColumns.value.reduce((s,w)=>s+w,0))
const tableWidthInput=ref('')
watch(tableWidth,value=>{tableWidthInput.value=String(Math.round(value*100)/100)}, {immediate:true})
function changeTableMode(mode){
 try{const next=copy(props.node);next.format??={};next.format.widthMode=mode
   if(mode==='fixed')next.columnWidthsMm=[...effectiveColumns.value] // Freeze the visible Fill width on transition to Fixed
   emit('change',next);delete fieldErrors.tableWidth
 }catch(e){fieldErrors.tableWidth=e.message}
}
function changeFillStrategy(strategy){const next=copy(props.node);next.format??={};next.format.fillStrategy=strategy;emit('change',next)}
function clearColumnWidths(){const next=copy(props.node);delete next.columnWidthsMm;next.format??={};next.format.widthMode='fill';emit('change',next)}
function applyTableWidth(target){
 try{
  const n=Number(target)
  if(props.availableWidthMm>0&&n>props.availableWidthMm+0.05)throw Error(`Ширина больше доступной области (${props.availableWidthMm.toFixed(1)} мм)`)
  const next=copy(props.node),from=effectiveColumns.value
  next.columnWidthsMm=scaleColumns(from,n)
  next.format??={};next.format.widthMode='fixed'
  emit('change',next);delete fieldErrors.tableWidth
 }catch(e){fieldErrors.tableWidth=e.message}
}
const fieldErrors=reactive({})
const editingJson=reactive({})
const reads=(path)=>readProperty(props.node,path)
function edit(field,raw){
 try{
  let value=raw
  if(field.type==='number'){
   if(raw===''||raw===null){value=undefined}
   else {value=Number(raw);if(!Number.isFinite(value)|| (field.min!==undefined && value<field.min))throw Error(`Минимальное значение: ${field.min??'—'}`)}
  }else if(field.type==='numbers'){
   if(field.path.join('.')==='columnWidthsMm'&&String(raw).trim()===''){clearColumnWidths();return}
   value=parseNumbers(raw)
  }
  else if(field.type==='json')value=JSON.parse(raw)
  else if(field.type==='select'||field.type==='text'||field.type==='colorText')value=raw===''?undefined:raw
  delete fieldErrors[field.path.join('.')]
  emit('change',setProperty(props.node,field.path,value))
 }catch(e){fieldErrors[field.path.join('.')]=e.message}
}
function fieldJson(field){const key=field.path.join('.');return editingJson[key]??JSON.stringify(reads(field.path)??(field.path.at(-1)==='items'?[]:{}),null,2)}
function patchRun(index,part,key,value){const next=copy(props.node);next.content??=[];next.content[index]??={value:''};if(part==='style'){next.content[index].style??={};if(value===undefined)delete next.content[index].style[key];else next.content[index].style[key]=value}else{if(value===undefined)delete next.content[index][part];else next.content[index][part]=value;if(part==='field'&&value)delete next.content[index].value;if(part==='value'&&value)delete next.content[index].field}emit('change',next)}
function runValue(run,style){return style?run?.style?.[style]:undefined}
function addBranch(){const next=copy(props.node);next.branches??=[];next.branches.push({test:'data.condition',children:[]});emit('change',next)}
function editBranch(i,test){const next=copy(props.node);next.branches[i].test=test;emit('change',next)}
function deleteBranch(i){const next=copy(props.node);next.branches.splice(i,1);emit('change',next)}
const placementWarnings=computed(()=>{
 if(props.node?.type!=='image')return []
 const p=props.node.format?.placement||{}, mode=p.mode||'inline', anchor=p.anchor||'cell'
 const warnings=[]
 if(mode==='overlay')warnings.push('DOCX: задайте обеим картинкам одну привязку и пересекающиеся координаты. Порядок наложения: большее число выше. Canvas показывает структуру, наложение проверяйте в DOCX Preview.')
 if(p.zIndex!==undefined)warnings.push('PDF: порядок наложения zIndex пока не поддерживается.')
 if(mode==='floating')warnings.push('PDF: обтекание изображения не поддерживается. DOCX: поддерживается.')
 if(mode==='overlay'&&!['cell','paragraph'].includes(anchor))warnings.push('PDF: наложение с привязкой к странице/контейнеру пока не поддерживается; DOCX: привязка приблизительная.')
 if(mode!=='inline'&&(p.horizontal?.align&&p.horizontal.align!=='left'||p.vertical?.align&&p.vertical.align!=='top'))warnings.push('DOCX: align в текущем backend не применяется — учитываются offsetMm.')
 if(props.node.format?.rotationDeg)warnings.push('PDF: поворот изображения пока не поддерживается.')
 if(p.opacity!==undefined&&p.opacity!==1)warnings.push('PDF: прозрачность изображения пока не поддерживается.')
 return warnings
})
function valueText(field){const v=reads(field.path);return v==null?'':String(v)}
</script>
<template>
 <div class="property-form">
  <div v-if="node.type==='table'" class="property-group table-geometry-editor">
   <div class="table-geometry-title">Ширина и положение таблицы</div>
   <div class="table-geometry-fields">
    <label class="property-field"><span>Режим ширины</span><select :disabled="readOnly" :value="tableMode" @change="e=>changeTableMode(e.target.value)"><option value="fixed">Фиксированная (мм)</option><option value="fill">По всей доступной ширине</option></select></label>
    <label class="property-field"><span>Общая ширина, мм</span><input type="number" min="1" step="0.5" :disabled="readOnly||tableMode==='fill'" v-model="tableWidthInput" @change="applyTableWidth(tableWidthInput)"/></label>
    <label class="property-field"><span>Заполнение колонок</span><select :disabled="readOnly||tableMode!=='fill'||!node.columnWidthsMm?.length" :value="node.format?.fillStrategy||'proportional'" @change="e=>changeFillStrategy(e.target.value)"><option value="proportional">Пропорционально</option><option value="last">Только последнюю колонку</option></select></label>
    <label class="property-field"><span>Выравнивание</span><select :disabled="readOnly||tableMode==='fill'" :value="node.format?.align||'left'" @change="e=>emit('change',setProperty(node,['format','align'],e.target.value))"><option value="left">Слева</option><option value="center">По центру</option><option value="right">Справа</option></select></label>
   </div>
   <div class="table-geometry-actions"><button class="mini" type="button" :disabled="readOnly" @click="clearColumnWidths">Равные колонки (авто)</button><span class="muted small">{{tableColumnCount(node)}} кол. · {{tableWidth.toFixed(1)}} мм / доступно {{availableWidthMm.toFixed(1)}} мм</span></div>
   <p v-if="fieldErrors.tableWidth" class="error small">{{fieldErrors.tableWidth}}</p>
   <div class="muted small">Без columnWidthsMm колонки равны; Fill сохраняет режим при смене Canvas. При [30, 30, 30] и ширине 180 мм пропорционально получается [60, 60, 60].</div>
  </div>
  <div v-if="node.type==='container' && Number(node.format?.heightMm)>0" class="image-placement-notice image-placement-warning">Высота контейнера: в редакторе задаёт минимальную высоту. PDF/DOCX пока не гарантируют точно такую же высоту.</div>
  <div v-if="node.type==='image'" class="image-placement-notice"><strong>Позиционирование изображения</strong><p>Горизонтальная группа изображений: Container → direction: horizontal, затем Image Units внутри контейнера.</p><p v-for="warning in placementWarnings" :key="warning" class="image-placement-warning">⚠ {{warning}}</p></div>
  <details v-for="(group,index) in groups" :key="group.name" class="property-group" open>
   <summary>{{group.name}} <span>{{group.fields.length}}</span></summary>
   <div class="property-grid">
    <template v-for="field in group.fields" :key="field.path.join('.')">
     <div v-if="field.type==='runs'" class="property-wide">
      <div v-for="(run,i) in (node.content||[])" :key="i" class="property-run">
       <div class="property-run-header"><strong>Run {{i+1}}</strong><button class="mini" :disabled="readOnly" @click="emit('change',removeRun(node,i))">Удалить</button></div>
       <label class="property-field"><span>Текст</span><textarea rows="2" :disabled="readOnly" :value="run.value??''" @change="e=>patchRun(i,'value',null,e.target.value)"/></label>
       <label class="property-field"><span>Jinja field (альтернатива тексту)</span><input :disabled="readOnly" :value="run.field??''" @change="e=>patchRun(i,'field',null,e.target.value||undefined)"/></label>
       <div class="property-run-fields">
        <label v-for="styleField in textStyle(['style']).filter(f=>f.type!=='boolean')" :key="styleField.label" class="property-field"><span>{{styleField.label}}</span><input :disabled="readOnly" :type="styleField.type==='number'?'number':'text'" :min="styleField.min" :step="styleField.step" :value="runValue(run,styleField.path.at(-1))??''" @change="e=>patchRun(i,'style',styleField.path.at(-1),styleField.type==='number'?(e.target.value===''?undefined:Number(e.target.value)):e.target.value||undefined)"/></label>
       </div>
       <div class="property-toggles"><label v-for="styleField in textStyle(['style']).filter(f=>f.type==='boolean')" :key="styleField.label"><input type="checkbox" :disabled="readOnly" :checked="!!runValue(run,styleField.path.at(-1))" @change="e=>patchRun(i,'style',styleField.path.at(-1),e.target.checked)"/>{{styleField.label}}</label></div>
      </div>
      <button class="mini" :disabled="readOnly" @click="emit('change',addRun(node))">+ Добавить Run</button>
     </div>
     <div v-else-if="field.type==='branches'" class="property-wide">
      <div v-for="(branch,i) in (node.branches||[])" :key="i" class="branch-property"><label class="property-field"><span>{{i===0?'IF':'ELIF'}} {{i+1}} · условие</span><textarea rows="2" :disabled="readOnly" :value="branch.test||''" @change="e=>editBranch(i,e.target.value)"/></label><span class="muted small">Units в ветке: {{branch.children?.length||0}}</span><button class="mini danger" :disabled="readOnly||node.branches.length===1" @click="deleteBranch(i)">Удалить ветку</button></div>
      <button class="mini" :disabled="readOnly" @click="addBranch">+ Добавить ELIF</button>
     </div>
     <label v-else-if="field.type==='readonlyCount'" class="property-field"><span>{{field.label}}</span><input readonly :value="reads(field.path)?.length||0"/><small>Редактируется в дереве Units</small></label>
     <div v-else-if="field.type==='json'" class="property-field property-wide"><label>{{field.label}}</label><textarea class="code-input" rows="5" spellcheck="false" :disabled="readOnly" :value="fieldJson(field)" @input="e=>editingJson[field.path.join('.')]=e.target.value"/><button class="mini" :disabled="readOnly" @click="edit(field,fieldJson(field));delete editingJson[field.path.join('.')]"><span>Применить JSON</span></button></div>
     <label v-else class="property-field"><span>{{field.label}}</span>
      <input v-if="field.type==='boolean'" type="checkbox" :disabled="readOnly" :checked="!!reads(field.path)" @change="e=>edit(field,e.target.checked)"/>
      <select v-else-if="field.type==='select'" :disabled="readOnly" :value="reads(field.path)??field.options[0][0]" @change="e=>edit(field,e.target.value)"><option v-for="opt in field.options" :key="opt[0]" :value="opt[0]">{{opt[1]}}</option></select>
      <input v-else :type="field.type==='number'?'number':'text'" :min="field.min" :step="field.step" :disabled="readOnly" :value="field.type==='numbers'?(reads(field.path)||[]).join(', '):valueText(field)" :placeholder="field.type==='colorText'?'#333333':undefined" @change="e=>edit(field,e.target.value)"/>
      <small v-if="fieldErrors[field.path.join('.')]" class="error">{{fieldErrors[field.path.join('.')]}}</small>
     </label>
    </template>
   </div>
  </details>
  <p v-if="!groups.length" class="muted small">Для этого Unit пока нет типизированных полей. Используйте JSON ниже.</p>
 </div>
</template>
