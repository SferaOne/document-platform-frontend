/** AST operations kept framework-independent for regression tests. */
export const copy = value => JSON.parse(JSON.stringify(value))
export const initialPayload = () => ({
  layout: {type:'section',children:[]},
  canvas:{size:'A4',orientation:'portrait',margins:{topMm:15,bottomMm:15,leftMm:15,rightMm:15}},
  style:{},meta:{},assets:{},resources:{},data:{}
})
export const factories = {
  paragraph:()=>({type:'paragraph',format:{align:'left',spaceAfterMm:2},content:[{value:'Новый абзац',style:{fontSizePt:10}}]}),
  container:()=>({type:'container',format:{direction:'vertical'},children:[]}),
  section:()=>({type:'section',children:[]}),
  table:()=>({type:'table',headerRows:0,format:{widthMode:'fill',borderWidthPt:0.5,paddingMm:1},rows:[{cells:[{children:[factories.paragraph()]},{children:[factories.paragraph()]}]}]}),
  if:()=>({type:'if',branches:[{test:'data.enabled',children:[factories.paragraph()]}],else:[]}),
  for:()=>({type:'for',each:'data.items',as:'item',body:[factories.paragraph()]}),
  include:()=>({type:'include',ref:'templates/fragment.json',with:{}}),
  image:()=>({type:'image',src:'templates/pictures/sample.png',format:{widthMm:40}}),
  list:()=>({type:'list',items:[]})
}
export const getAt = (root,path) => path.reduce((acc,key)=>acc?.[key],root)
export const parentInfo = (root,path) => ({container:getAt(root,path.slice(0,-1)),key:path.at(-1)})
export function replaceAt(root,path,value){
  if(!path.length)return copy(value)
  const next=copy(root);const {container,key}=parentInfo(next,path);if(container==null)throw Error('Invalid node path');container[key]=copy(value);return next
}
export function removeAt(root,path){
  if(!path.length)throw Error('Cannot delete root')
  const next=copy(root);const {container,key}=parentInfo(next,path);if(!Array.isArray(container))throw Error('Cannot remove non-array member');container.splice(key,1);return next
}
export function moveAt(root,path,delta){
  if(!path.length)return root
  const next=copy(root);const {container,key}=parentInfo(next,path)
  if(!Array.isArray(container)||key+delta<0||key+delta>=container.length)return root
  const [node]=container.splice(key,1);container.splice(key+delta,0,node);return next
}
export function appendAt(root,path,collection,node){
  const next=copy(root);const owner=getAt(next,path)
  if(!Array.isArray(owner[collection]))throw Error(`No ${collection} collection on node`)
  owner[collection].push(copy(node));return next
}
export function printableWidth(canvas){
  const dimensions={A4:[210,297],A3:[297,420],Letter:[215.9,279.4]}
  let [width,height]=dimensions[canvas?.size]||dimensions.A4
  if(canvas?.orientation==='landscape')[width,height]=[height,width]
  const left=Number(canvas?.margins?.leftMm ?? 31.75),right=Number(canvas?.margins?.rightMm ?? 31.75)
  return Math.max(0,width-left-right)
}
export function walkAST(node,visitor,path=[]){
 if(!node || typeof node!=='object')return
 if(Array.isArray(node)){node.forEach((c,i)=>walkAST(c,visitor,[...path,i]));return}
 if(typeof node.type==='string')visitor(node,path)
 for(const key of ['children','rows','cells','body','else','branches'])if(Array.isArray(node[key]))walkAST(node[key],visitor,[...path,key])
}
export function labelNode(node){
 const name={section:'Раздел',container:'Контейнер',paragraph:'Абзац',table:'Таблица',if:'Условие',for:'Цикл',include:'Фрагмент',image:'Изображение',list:'Список'}[node?.type]||node?.type||'Узел'
 const text=node?.content?.map(x=>x.value||'').join(' ') || node?.ref || node?.each || ''
 return `${name}${text?' · '+String(text).slice(0,42):''}`
}
