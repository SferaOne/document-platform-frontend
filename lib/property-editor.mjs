/** Form schema for the existing JSON AST. No editor-only properties are persisted. */
import {copy} from './model.mjs'
import {unitKind} from './units.mjs'
const field=(path,label,type='text',extra={})=>({path,label,type,...extra})
const textStyle=(prefix)=>[
 field([...prefix,'fontFamily'],'Семейство шрифта'),
 field([...prefix,'fontSizePt'],'Размер, pt','number',{min:1,step:0.5}),
 field([...prefix,'color'],'Цвет текста','colorText'),
 ...[['bold','Жирный'],['italic','Курсив'],['underline','Подчёркивание'],['strikeThrough','Зачёркивание']].map(([key,label])=>field([...prefix,key],label,'boolean'))
]
const geometry=[field(['format','widthMm'],'Ширина, мм','number',{min:0,step:0.5}),field(['format','heightMm'],'Высота, мм','number',{min:0,step:0.5})]
const spacing=[field(['format','spaceBeforeMm'],'Интервал перед, мм','number',{min:0,step:0.5}),field(['format','spaceAfterMm'],'Интервал после, мм','number',{min:0,step:0.5}),field(['format','firstLineIndentMm'],'Отступ первой строки, мм','number',{step:0.5})]
const blockFormat=[field(['format','paddingMm'],'Внутренние поля, мм','number',{min:0,step:0.5}),field(['format','borderWidthPt'],'Толщина границ, pt','number',{min:0,step:0.5})]
const group=(name,fields)=>({name,fields})
export function propertyGroups(node){
 const kind=unitKind(node)
 switch(kind){
 case 'paragraph':return [
  group('Абзац',[field(['format','align'],'Выравнивание','select',{options:[['left','Слева'],['center','По центру'],['right','Справа'],['justify','По ширине']]}),...spacing]),
  group('Текстовые фрагменты',[field(['content'],'Runs','runs')])]
 case 'container':return [group('Расположение',[field(['format','direction'],'Направление','select',{options:[['vertical','Вертикальное'],['horizontal','Горизонтальное']]}),...geometry,...blockFormat])]
 case 'section':return [group('Раздел',[...blockFormat])]
 case 'image':return [
  group('Источник',[field(['src'],'URL, s3:// или asset')]),
  group('Размер',[...geometry,field(['format','rotationDeg'],'Поворот, градусы','number',{step:1})]),
  group('Расположение',[ 
   field(['format','placement','mode'],'Режим','select',{options:[['inline','В потоке'],['overlay','Наложение (без обтекания)'],['floating','Обтекание текстом (DOCX)']]}),
   field(['format','placement','anchor'],'Привязка','select',{options:[['cell','Ячейка'],['paragraph','Абзац'],['container','Контейнер'],['page','Страница']]}),
   field(['format','placement','layer'],'Слой','select',{options:[['front','Перед текстом'],['behind','За текстом']]}),
   field(['format','placement','zIndex'],'Порядок наложения, большее число выше','number',{min:0,max:4294967295,step:1,integer:true}),
   field(['format','placement','wrap'],'Обтекание','select',{options:[['none','Нет'],['square','По контуру прямоугольника'],['topBottom','Сверху и снизу']]}),
   field(['format','placement','horizontal','align'],'Горизонтальное выравнивание','select',{options:[['left','Слева'],['center','Центр'],['right','Справа']]}),
   field(['format','placement','horizontal','offsetMm'],'Сдвиг X, мм','number',{step:0.5}),
   field(['format','placement','vertical','align'],'Вертикальное выравнивание','select',{options:[['top','Сверху'],['center','Центр'],['bottom','Снизу']]}),
   field(['format','placement','vertical','offsetMm'],'Сдвиг Y, мм','number',{step:0.5})
  ])
 ]
 case 'table':return [group('Таблица',[field(['columnWidthsMm'],'Базовые ширины / пропорции колонок','numbers',{min:0.01}),field(['headerRows'],'Число строк заголовка','number',{min:0,step:1})]),group('Оформление',[...blockFormat])]
 case 'row':return [group('Строка',[field(['cells'],'Количество ячеек (структура)','readonlyCount')])]
 case 'cell':return [group('Ячейка',[field(['colSpan'],'Объединение по колонкам','number',{min:1,step:1}),field(['rowSpan'],'Объединение по строкам','number',{min:1,step:1}),...blockFormat])]
 case 'if':return [group('Условные ветки',[field(['branches'],'Условия IF / ELIF','branches')]),group('Иначе',[field(['else'],'Количество Units в ELSE','readonlyCount')])]
 case 'branch':return [group('Условная ветка',[field(['test'],'Выражение Jinja2')])]
 case 'for':return [group('Цикл',[field(['each'],'Источник коллекции'),field(['as'],'Переменная цикла')])]
 case 'include':return [group('Подключение',[field(['ref'],'JSON-фрагмент'),field(['with'],'Параметры with','json')])]
 case 'list':return [group('Список',[field(['kind'],'Тип списка','select',{options:[['unordered','Маркированный'],['ordered','Нумерованный']]}),field(['items'],'Элементы списка','json')])]
 default:return []
 }
}
export function readProperty(node,path){return path.reduce((v,key)=>v?.[key],node)}
/** Update only the requested path. Empty nullable scalar removes an optional field. */
export function setProperty(node,path,value){
 if(!node||!path.length)throw Error('Invalid property path')
 const out=copy(node);let cur=out
 for(const key of path.slice(0,-1)){
  if(cur[key]==null)cur[key]=typeof path[path.indexOf(key)+1]==='number'?[]:{}
  cur=cur[key]
 }
 const key=path.at(-1)
 if(value===undefined){if(Array.isArray(cur))throw Error('Cannot delete array item via property control');delete cur[key]}
 else cur[key]=copy(value)
 if(node.type==='image'&&path.join('.')==='format.placement.mode'&&value==='overlay'){
  cur.anchor??='paragraph'
  cur.layer??='front'
  cur.wrap??='none'
 }
 return out
}
export function parseNumbers(raw){
 const parts=String(raw).split(',').map(s=>s.trim()).filter(Boolean)
 if(!parts.length)return []
 const nums=parts.map(Number)
 if(nums.some(n=>!Number.isFinite(n)||n<=0))throw Error('Ширины колонок должны быть положительными числами')
 return nums
}
export function updateRun(node,index,part,key,value){
 const next=copy(node);next.content??=[];next.content[index]??={value:''}
 if(part==='style'){
  next.content[index].style??={}
  if(value===undefined)delete next.content[index].style[key];else next.content[index].style[key]=value
 }else{
  if(value===undefined)delete next.content[index][key];else next.content[index][key]=value
 }
 return next
}
export function addRun(node){const next=copy(node);next.content??=[];next.content.push({value:'',style:{}});return next}
export function removeRun(node,index){const next=copy(node);next.content??=[];next.content.splice(index,1);return next}
export {textStyle}
