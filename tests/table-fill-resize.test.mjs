import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initialPayload} from '../lib/model.mjs'
import {scaleColumns,resolvedColumns,tableColumnCount,tableWidthMode} from '../lib/table-layout.mjs'
import {pointerMm,sizeFromPixels} from '../lib/resize-pointer.mjs'
import {resizeTable} from '../lib/palette.mjs'

test('30/30/30 expands proportionally to 60/60/60 on 180mm Fill table',()=>{
 const table={type:'table',columnWidthsMm:[30,30,30],format:{widthMode:'fill'}}
 assert.deepEqual(resolvedColumns(table,180),[60,60,60])
 assert.equal(tableWidthMode(table),'fill')
})
test('last-column Fill keeps leading widths and expands last explicitly',()=>{
 const table={type:'table',columnWidthsMm:[30,30,30],format:{widthMode:'fill',fillStrategy:'last'}}
 assert.deepEqual(resolvedColumns(table,180),[30,30,120])
 assert.throws(()=>resolvedColumns(table,50),/Последняя колонка/)
})
test('no explicit widths makes equal columns and defaults to Fill',()=>{
 const table={type:'table',rows:[{cells:[{},{},{}]}],format:{}}
 assert.equal(tableColumnCount(table),3)
 assert.equal(tableWidthMode(table),'fill')
 assert.deepEqual(resolvedColumns(table,180),[60,60,60])
})
test('old fixed-width tables stay fixed by default',()=>{
 const table={type:'table',columnWidthsMm:[30,30,30],format:{align:'center'}}
 assert.equal(tableWidthMode(table),'fixed')
 assert.deepEqual(resolvedColumns(table,180),[30,30,30])
})
test('dragging Fill table edge commits physical width and turns off Fill',()=>{
 const root=initialPayload()
 root.layout.children=[{type:'table',columnWidthsMm:[30,30,30],format:{widthMode:'fill'},rows:[{cells:[{},{},{}]}]}]
 const output=resizeTable(root,['layout','children',0],150,180)
 assert.deepEqual(output.layout.children[0].columnWidthsMm,[50,50,50])
 assert.equal(output.layout.children[0].format.widthMode,'fixed')
 assert.equal(root.layout.children[0].format.widthMode,'fill')
 assert.throws(()=>resizeTable(root,['layout','children',0],181,180),/шире доступной/)
})
test('pointer resize compensates Canvas zoom, preserving millimetres',()=>{
 assert.equal(pointerMm(50,100,127,100,180),60)
 assert.equal(pointerMm(50,100,127,200,180),55)
 assert.equal(pointerMm(50,100,73,100,180),40)
 assert.equal(sizeFromPixels(135,100),50)
 assert.equal(sizeFromPixels(270,200),50)
})
test('new table is full-width with implicit equal columns',async()=>{
 const {factories}=await import('../lib/model.mjs')
 const created=factories.table()
 assert.equal(created.columnWidthsMm,undefined)
 assert.equal(created.format.widthMode,'fill')
 assert.deepEqual(resolvedColumns(created,180),[90,90])
})
test('horizontal container constrains the width available to child tables',async()=>{
 const {availableWidthForNode}=await import('../lib/table-layout.mjs')
 const root=initialPayload()
 root.layout.children.push({type:'container',format:{direction:'horizontal',gapMm:10},children:[
  {type:'table',rows:[{cells:[{},{}]}]},
  {type:'table',rows:[{cells:[{},{}]}]}
 ]})
 assert.equal(availableWidthForNode(root,['layout','children',0,'children',0]),85)
 assert.equal(availableWidthForNode(root,['layout','children',0,'children',1]),85)
})
