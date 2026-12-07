import {resolvedColumns,tableColumnCount,scaleColumns} from './table-layout.mjs'
import {getAt} from './model.mjs'
import {getChildSlots,isAllowed,insertUnit,unitKind} from './units.mjs'
export const PALETTE_GROUPS=[
 {id:'basic',title:'Standard',items:[['paragraph','Абзац','¶'],['container','Контейнер','▣'],['section','Раздел','§'],['list','Список','☷']]},
 {id:'layout',title:'Layout',items:[['table','Таблица','▦'],['row','Строка','☰'],['cell','Ячейка','▫'],['image','Изображение','▧']]},
 {id:'logic',title:'Jinja',items:[['if','Условие IF','◇'],['for','Цикл FOR','↻'],['include','Include','↳']]}
]
export const PALETTE_MIME='application/x-document-unit-kind'
export function availableDestinations(root,selectedPath,kind){
 const result=[]
 // Inner slots take priority. Allows a selected row to receive a cell.
 for(const slot of getChildSlots(root,selectedPath))if(isAllowed(root,slot.path,kind))result.push({slotPath:slot.path,index:getAt(root,slot.path).length})
 // Otherwise append adjacent to selected node.
 if(Number.isInteger(selectedPath.at(-1))){
  const slotPath=selectedPath.slice(0,-1)
  if(isAllowed(root,slotPath,kind))result.push({slotPath,index:selectedPath.at(-1)+1})
 }
 return result
}
export function placeSelected(root,selectedPath,kind){
 const destination=availableDestinations(root,selectedPath,kind)[0]
 if(!destination)throw Error(`Выбранное место не допускает компонент «${kind}». Выберите подходящий контейнер или область в документе.`)
 return insertUnit(root,destination.slotPath,kind,destination.index)
}
export function resizeUnit(root,path,axis,mm){
 const node=getAt(root,path),kind=unitKind(node)
 if(!['container','image'].includes(kind))throw Error(`Resize для ${kind} пока не поддерживается контрактом Layout`)
 if(axis!=='widthMm'&&axis!=='heightMm')throw Error('Неизвестное измерение')
 const n=Math.round(Number(mm)*2)/2
 if(!Number.isFinite(n)||n<5||n>1000)throw Error('Размер должен быть от 5 до 1000 мм')
 const next=structuredClone(root),target=getAt(next,path)
 target.format??={};target.format[axis]=n
 return next
}
export function resizeTable(root,path,mm,availableMm=1000){
 const node=getAt(root,path)
 if(unitKind(node)!=='table')throw Error('Изменение ширины допустимо только для таблицы')
 const count=tableColumnCount(node)
 const target=Math.round(Number(mm)*2)/2
 if(count<1||!Number.isFinite(target)||target<count*2||target>1000)throw Error('Ширина таблицы вне допустимого диапазона')
 if(Number.isFinite(availableMm)&&target>availableMm+0.05)throw Error(`Таблица шире доступной области (${availableMm} мм)`)
 const current=resolvedColumns(node,Number(availableMm)>0?Number(availableMm):target)
 const next=structuredClone(root),out=getAt(next,path)
 out.columnWidthsMm=scaleColumns(current,target)
 out.format??={}
 out.format.widthMode='fixed' // Dragging the table edge explicitly switches Fill to Fixed.
 return next
}
