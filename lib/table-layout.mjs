/** Table layout rules shared by Canvas, Property Editor and resizing.
 * No explicit columnWidthsMm => columns are equally distributed across available width.
 * Existing tables without format.widthMode remain fixed-size for compatibility.
 */
import {getAt, printableWidth} from './model.mjs'

const MAX_MM=1000
const round2=n=>Math.round((n+Number.EPSILON)*100)/100
export function tableColumnCount(table){
  if(Array.isArray(table?.columnWidthsMm)&&table.columnWidthsMm.length)return table.columnWidthsMm.length
  return Math.max(0,...(table?.rows||[]).filter(r=>Array.isArray(r?.cells)).map(r=>r.cells.reduce((n,c)=>n+spanColumns(c),0)))
}
export function tableWidthMode(table){
  return table?.format?.widthMode || (table?.columnWidthsMm?.length ? 'fixed' : 'fill')
}
export function tableWidthMm(table){
  return Array.isArray(table?.columnWidthsMm)?round2(table.columnWidthsMm.reduce((s,w)=>s+Number(w||0),0)):0
}
export function scaleColumns(widths,targetMm){
  if(!Array.isArray(widths)||!widths.length||widths.some(w=>!Number.isFinite(Number(w))||Number(w)<=0))throw Error('Ширины колонок должны быть положительными')
  const target=Number(targetMm),total=widths.reduce((s,w)=>s+Number(w),0)
  if(!Number.isFinite(target)||target<=0||target>MAX_MM)throw Error('Недопустимая ширина таблицы')
  const scaled=widths.map(w=>round2(Number(w)/total*target))
  scaled[scaled.length-1]=round2(target-scaled.slice(0,-1).reduce((s,w)=>s+w,0))
  if(scaled.some(w=>w<=0))throw Error('После масштабирования возникла нулевая колонка')
  return scaled
}
export function resolvedColumns(table,availableMm){
  const count=tableColumnCount(table)
  if(count<1)throw Error('Таблица не содержит колонок')
  const explicit=table?.columnWidthsMm
  const valid=Array.isArray(explicit)&&explicit.length===count&&explicit.every(w=>Number.isFinite(Number(w))&&Number(w)>0)
  if(Array.isArray(explicit)&&explicit.length&&!valid)throw Error('Некорректные явные ширины колонок')
  const mode=tableWidthMode(table)
  if(!['fixed','fill'].includes(mode))throw Error('Недопустимый режим ширины таблицы')
  if(mode==='fixed'&&valid)return explicit.map(Number)
  const available=Number(availableMm)
  if(!Number.isFinite(available)||available<=0||available>MAX_MM)throw Error('Нет доступной ширины для таблицы')
  if(!valid)return scaleColumns(Array(count).fill(1),available)
  if(table.format?.fillStrategy==='last'){
    const out=explicit.map(Number)
    out[count-1]=round2(available-out.slice(0,-1).reduce((s,w)=>s+w,0))
    if(out[count-1]<=0)throw Error('Последняя колонка не может вместить оставшуюся ширину')
    return out
  }
  return scaleColumns(explicit,available)
}
export function columnGridStyle(widths=[],count=0){
  const valid=Array.isArray(widths)&&widths.length>0&&widths.every(w=>Number.isFinite(Number(w))&&Number(w)>0)
  return {gridTemplateColumns:valid?widths.map(w=>`minmax(0, ${Number(w)}fr)`).join(' '):`repeat(${Math.max(1,count)}, minmax(0, 1fr))`}
}
export function spanColumns(node){const n=Number(node?.colSpan??1);return Number.isInteger(n)&&n>0?n:1}
export function enclosingTable(root,path){
  for(let end=path.length-1;end>=1;end--){const candidate=getAt(root,path.slice(0,end));if(candidate?.type==='table')return candidate}
  return null
}
/** Parent's printable width, bounded by container width and table-cell tracks. */
export function availableWidthForNode(payload,path){
  let available=printableWidth(payload?.canvas||{})
  for(let end=1;end<path.length;end++){
    const ancestor=getAt(payload,path.slice(0,end))
    const width=Number(ancestor?.format?.widthMm)
    if((ancestor?.type==='container'||ancestor?.type==='section')&&Number.isFinite(width)&&width>0)available=Math.min(available,width)
    if(ancestor?.type==='container'&&ancestor?.format?.direction==='horizontal'&&path[end]==='children'){
      const count=ancestor.children?.length||1
      const gap=Math.max(0,Number(ancestor.format?.gapMm)||0)
      available=Math.max(0,(available-gap*(count-1))/count)
    }
    if(path[end]==='children'&&Number.isInteger(path[end-1])&&path[end-2]==='cells'){
      const cellPath=path.slice(0,end),cell=getAt(payload,cellPath),table=enclosingTable(payload,cellPath)
      if(table){
        const row=getAt(payload,cellPath.slice(0,-2)),cellIndex=cellPath.at(-1)
        let start=0
        for(let i=0;i<cellIndex;i++)start+=spanColumns(row?.cells?.[i])
        try{const cols=resolvedColumns(table,available),mm=cols.slice(start,start+spanColumns(cell)).reduce((s,w)=>s+w,0);if(mm>0)available=Math.min(available,mm)}catch{}
      }
    }
  }
  return Math.max(0,available)
}
