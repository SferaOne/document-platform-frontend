import test from 'node:test'
import assert from 'node:assert/strict'
import {initialPayload} from '../lib/model.mjs'
import {PALETTE_GROUPS,availableDestinations,placeSelected,resizeUnit,resizeTable} from '../lib/palette.mjs'
import {insertUnit} from '../lib/units.mjs'

test('palette exposes Standard, Layout and Jinja categories',()=>{
 assert.deepEqual(PALETTE_GROUPS.map(x=>x.id),['basic','layout','logic'])
 assert.ok(PALETTE_GROUPS.flatMap(x=>x.items).some(x=>x[0]==='if'))
})
test('click-to-add inserts paragraph in selected root section',()=>{
 const result=placeSelected(initialPayload(),['layout'],'paragraph')
 assert.equal(result.root.layout.children[0].type,'paragraph')
 assert.deepEqual(result.path,['layout','children',0])
})
test('palette does not insert a table cell into section',()=>{
 assert.equal(availableDestinations(initialPayload(),['layout'],'cell').length,0)
 assert.throws(()=>placeSelected(initialPayload(),['layout'],'cell'),/не допускает/)
})
test('palette can create a cell in a selected table row',()=>{
 let root=placeSelected(initialPayload(),['layout'],'table').root
 const row=['layout','children',0,'rows',0]
 const result=placeSelected(root,row,'cell')
 assert.equal(result.root.layout.children[0].rows[0].cells.length,3)
})
test('resize updates width in mm without modifying canvas',()=>{
 const input=placeSelected(initialPayload(),['layout'],'container')
 const result=resizeUnit(input.root,input.path,'widthMm',67.36)
 assert.equal(result.layout.children[0].format.widthMm,67.5)
 assert.deepEqual(result.canvas,input.root.canvas)
 assert.equal(input.root.layout.children[0].format.widthMm,undefined)
})
test('table resize scales columns and preserves total',()=>{
 const input=placeSelected(initialPayload(),['layout'],'table')
 const out=resizeTable(input.root,input.path,180)
 assert.deepEqual(out.layout.children[0].columnWidthsMm,[90,90])
 assert.equal(input.root.layout.children[0].columnWidthsMm,undefined)
})
test('unsupported kinds cannot be freely resized',()=>{
 const input=placeSelected(initialPayload(),['layout'],'paragraph')
 assert.throws(()=>resizeUnit(input.root,input.path,'widthMm',90),/пока не поддерживается/)
})
