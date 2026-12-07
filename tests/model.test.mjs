import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initialPayload,factories,appendAt,removeAt,moveAt,replaceAt,walkAST,printableWidth} from '../lib/model.mjs'
test('immutable edits and save payload structure',()=>{
 const p=initialPayload();const a=appendAt(p,['layout'],'children',factories.paragraph());assert.equal(p.layout.children.length,0);assert.equal(a.layout.children.length,1)
 const b=replaceAt(a,['layout','children',0,'content',0,'value'],'Edited');assert.equal(a.layout.children[0].content[0].value,'Новый абзац');assert.equal(b.layout.children[0].content[0].value,'Edited')
 assert.equal(removeAt(b,['layout','children',0]).layout.children.length,0)
})
test('node moves keep order in arrays',()=>{
 let p=initialPayload();p=appendAt(p,['layout'],'children',factories.paragraph());p=appendAt(p,['layout'],'children',factories.table());const moved=moveAt(p,['layout','children',1],-1);assert.equal(moved.layout.children[0].type,'table')
})
test('traversal includes inactive if branches and table cells',()=>{
 const found=[];walkAST(factories.if(),node=>found.push(node.type));assert.deepEqual(found,['if','paragraph'])
 const table=[];walkAST(factories.table(),node=>table.push(node.type));assert.equal(table.filter(x=>x==='paragraph').length,2)
})
test('canvas landscape print width includes margins',()=>{
 const p=initialPayload();p.canvas.orientation='landscape';p.canvas.margins.leftMm=10;p.canvas.margins.rightMm=10;assert.equal(printableWidth(p.canvas),277)
})
test('new layout tables do not mark their only row as a repeating header',()=>{
 const table=factories.table();assert.equal(table.headerRows,0);assert.equal(table.rows.length,1)
})
