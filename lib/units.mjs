/** Editor-only structural addressing. Paths are arrays into the original JSON AST;
 * no synthetic IDs or editor metadata are persisted to PostgreSQL. */
import {copy,getAt,factories} from './model.mjs'
export const samePath=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export const isPrefix=(a,b)=>a.length<=b.length && a.every((x,i)=>x===b[i])
export function unitKind(node){
 if(node?.type)return node.type
 if(Array.isArray(node?.cells))return 'row'
 if(node?.test!==undefined && Array.isArray(node?.children))return 'branch'
 if(Array.isArray(node?.children))return 'cell'
 return 'unknown'
}
export const displayName=node=>({row:'Строка',cell:'Ячейка',branch:'Ветка IF',paragraph:'Абзац',section:'Раздел',table:'Таблица',container:'Контейнер',image:'Изображение',list:'Список',if:'Условие',for:'Цикл',include:'Фрагмент'})[unitKind(node)]||unitKind(node)
/** The valid target collections for a concrete AST unit. */
export function slotsFor(node){
 const kind=unitKind(node)
 if(kind==='section'||kind==='container'||kind==='cell')return [{key:'children',kinds:['paragraph','table','container','image','if','for','include','list','section']}]
 if(kind==='table')return [{key:'rows',kinds:['row','for','if']}]
 if(kind==='row')return [{key:'cells',kinds:['cell']}]
 if(kind==='if')return [ ...(node.branches||[]).map((_,i)=>({key:'children',at:['branches',i],kinds:['paragraph','table','container','image','if','for','include','list','row','cell']})),{key:'else',kinds:['paragraph','table','container','image','if','for','include','list','row','cell']}]
 if(kind==='for')return [{key:'body',kinds:['paragraph','table','container','image','if','for','include','list','row','cell']}]
 if(kind==='branch')return [{key:'children',kinds:['paragraph','table','container','image','if','for','include','list','row','cell']}]
 if(kind==='list')return [] // list.items is distinct from children; deliberately not treated as units
 return []
}
export function slotsAt(root,path){const n=getAt(root,path);return slotsFor(n).map(s=>({...s,path:[...path,...(s.at||[]),s.key]}))}
export function isAllowed(root,path,kind){const arr=getAt(root,path);if(!Array.isArray(arr))return false;const owner=getAt(root,path.slice(0,-1));const collection=path.at(-1)
 const slot=slotsFor(owner).find(s=>s.key===collection && !s.at)
 return !!slot && slot.kinds.includes(kind)
}
export function newUnit(kind,context={}){
 if(kind==='row'){const count=Math.max(1,context.columns||2);return {cells:Array.from({length:count},()=>newUnit('cell'))}}
 if(kind==='cell')return {children:[factories.paragraph()]}
 if(kind==='branch')return {test:'data.condition',children:[factories.paragraph()]}
 const make=factories[kind];if(!make)throw Error('Неизвестный тип элемента: '+kind)
 return copy(make())
}
export function insertUnit(root,slotPath,kind,index,context={}){
 if(!isAllowed(root,slotPath,kind))throw Error(`Элемент ${kind} нельзя вставить в ${slotPath.join('/')}`)
 const next=copy(root);const arr=getAt(next,slotPath)
 if(!Number.isInteger(index)||index<0||index>arr.length)throw Error('Недопустимая позиция вставки')
 const unit=newUnit(kind,context)
 if(kind==='row'){const tablePath=slotPath.slice(0,-1);unit.cells=Array.from({length:getAt(next,tablePath)?.columnWidthsMm?.length||2},()=>newUnit('cell'))}
 arr.splice(index,0,unit)
 return {root:next,path:[...slotPath,index]}
}
export function relocate(root,sourcePath,targetSlot,index){
 if(!sourcePath.length||sourcePath.length===1)throw Error('Корневой узел нельзя перемещать')
 if(!Number.isInteger(sourcePath.at(-1)))throw Error('Можно перемещать только элементы коллекций')
 if(isPrefix(sourcePath,targetSlot))throw Error('Нельзя переместить элемент внутрь самого себя')
 const element=getAt(root,sourcePath);if(!element)throw Error('Источник не найден')
 if(!isAllowed(root,targetSlot,unitKind(element)))throw Error(`Перемещение ${unitKind(element)} в этот контейнер запрещено`)
 const oldSlot=sourcePath.slice(0,-1);const sourceIdx=sourcePath.at(-1)
 const next=copy(root),source=getAt(next,oldSlot),target=getAt(next,targetSlot)
 if(!Number.isInteger(index)||index<0||index>target.length)throw Error('Неверный индекс вставки')
 const [moved]=source.splice(sourceIdx,1)
 const adjusted=samePath(oldSlot,targetSlot)&&sourceIdx<index?index-1:index
 target.splice(adjusted,0,moved)
 // Removing an earlier sibling shifts paths that traverse later siblings.
 const changedSlot=[...targetSlot]
 if(!samePath(oldSlot,targetSlot)&&isPrefix(oldSlot,changedSlot)&&changedSlot.length>oldSlot.length){
  const k=oldSlot.length
  if(Number.isInteger(changedSlot[k])&&changedSlot[k]>sourceIdx)changedSlot[k]--
 }
 return {root:next,path:[...changedSlot,adjusted]}
}
export function removeUnit(root,path){
 if(path.length<=1||!Number.isInteger(path.at(-1)))throw Error('Нельзя удалить корневой или служебный узел')
 const next=copy(root),arr=getAt(next,path.slice(0,-1));if(!Array.isArray(arr))throw Error('Некорректный путь')
 arr.splice(path.at(-1),1);return {root:next,path:path.slice(0,-2)}
}
export function slotContext(root,slotPath){const node=getAt(root,slotPath.slice(0,-1));return {columns:node?.columnWidthsMm?.length}}
export function getChildSlots(root,path){const node=getAt(root,path);if(!node)return []
 const kind=unitKind(node)
 if(kind==='if')return [...(node.branches||[]).map((b,i)=>({path:[...path,'branches',i,'children'],label:`IF ${i+1}: ${b.test||'условие'}`,kinds:slotsFor(b)[0]?.kinds||['paragraph','table','container','image','if','for','include','list','row','cell']})),{path:[...path,'else'],label:'ELSE',kinds:slotsFor(node).at(-1).kinds}]
 return slotsAt(root,path).map(s=>({...s,label:({children:'Содержимое',rows:'Строки',cells:'Ячейки',body:'Тело цикла',else:'ELSE'})[s.key]||s.key}))
}
export function walkUnits(root,path=['layout'],visit=()=>{}){
 const node=getAt(root,path);if(!node)return;visit(node,path)
 for(const slot of getChildSlots(root,path)){
  const children=getAt(root,slot.path)||[]
  children.forEach((child,i)=>walkUnits(root,[...slot.path,i],visit))
 }
}
