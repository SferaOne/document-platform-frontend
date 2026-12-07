import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initialPayload, factories,getAt,copy} from '../lib/model.mjs'
import {unitKind,getChildSlots,insertUnit,relocate,removeUnit,walkUnits} from '../lib/units.mjs'

test('unit insertion by button works without DnD and preserves original payload',()=>{
 const before=initialPayload()
 const x=insertUnit(before,['layout','children'],'paragraph',0)
 assert.equal(before.layout.children.length,0)
 assert.equal(getAt(x.root,x.path).type,'paragraph')
 assert.deepEqual(x.path,['layout','children',0])
})
test('nested container insertion and cross-container relocation',()=>{
 let p=initialPayload()
 p=insertUnit(p,['layout','children'],'container',0).root
 p=insertUnit(p,['layout','children'],'container',1).root
 p=insertUnit(p,['layout','children',0,'children'],'paragraph',0).root
 const m=relocate(p,['layout','children',0,'children',0],['layout','children',1,'children'],0)
 assert.equal(getAt(m.root,['layout','children',0,'children']).length,0)
 assert.equal(getAt(m.root,m.path).type,'paragraph')
 assert.equal(getAt(p,['layout','children',0,'children']).length,1)
})
test('reorder within a collection retains correct indices and references',()=>{
 let p=initialPayload()
 p=insertUnit(p,['layout','children'],'paragraph',0).root
 p=insertUnit(p,['layout','children'],'image',1).root
 p=insertUnit(p,['layout','children'],'table',2).root
 const m=relocate(p,['layout','children',0],['layout','children'],3)
 assert.equal(m.root.layout.children[2].type,'paragraph')
 assert.deepEqual(m.path,['layout','children',2])
 const n=relocate(m.root,['layout','children',2],['layout','children'],0)
 assert.equal(n.root.layout.children[0].type,'paragraph')
})
test('prevent cycles and incompatible drop targets',()=>{
 let p=initialPayload()
 p=insertUnit(p,['layout','children'],'container',0).root
 p=insertUnit(p,['layout','children',0,'children'],'paragraph',0).root
 assert.throws(()=>relocate(p,['layout','children',0],['layout','children',0,'children'],0),/самого себя/)
 assert.throws(()=>insertUnit(p,['layout','children'],'cell',0),/нельзя вставить/)
 assert.throws(()=>relocate(p,['layout','children',0,'children',0],['layout','children',0,'children',0,'content'],0),/самого себя/)
})
test('table rows and cells create nested layouts with correct column count',()=>{
 let p=initialPayload()
 p=insertUnit(p,['layout','children'],'table',0).root
 const t=insertUnit(p,['layout','children',0,'rows'],'row',1)
 assert.equal(t.root.layout.children[0].rows[1].cells.length,2)
 const c=insertUnit(t.root,['layout','children',0,'rows',1,'cells'],'cell',2)
 assert.equal(c.root.layout.children[0].rows[1].cells.length,3)
 assert.equal(unitKind(getAt(c.root,c.path)),'cell')
 assert.equal(getAt(c.root,c.path).children[0].type,'paragraph')
})
test('if branches are represented as separate slots; even inactive branch is editable',()=>{
 let p=initialPayload();p=insertUnit(p,['layout','children'],'if',0).root
 const ifPath=['layout','children',0]
 const slots=getChildSlots(p,ifPath)
 assert.deepEqual(slots.map(s=>s.label),['IF 1: data.enabled','ELSE'])
 const r=insertUnit(p,[...ifPath,'else'],'paragraph',0)
 assert.equal(r.root.layout.children[0].else.length,1)
 let types=[];walkUnits(r.root,['layout'],n=>types.push(unitKind(n)))
 assert.equal(types.filter(t=>t==='paragraph').length,2)
})
test('for node supports both paragraph body and table row body as existing JSON AST',()=>{
 let p=initialPayload();p=insertUnit(p,['layout','children'],'table',0).root
 p=insertUnit(p,['layout','children',0,'rows'],'for',1).root
 const r=insertUnit(p,['layout','children',0,'rows',1,'body'],'row',0)
 assert.equal(r.root.layout.children[0].rows[1].body[0].cells.length,2)
})
test('delete structural node is immutable and root protected',()=>{
 const p=insertUnit(initialPayload(),['layout','children'],'paragraph',0).root
 assert.throws(()=>removeUnit(p,['layout']),/корневой/)
 const result=removeUnit(p,['layout','children',0])
 assert.equal(result.root.layout.children.length,0)
 assert.equal(p.layout.children.length,1)
})
test('cross-sibling move fixes selected path after source removal',()=>{
 let p=initialPayload()
 p=insertUnit(p,['layout','children'],'container',0).root
 p=insertUnit(p,['layout','children'],'container',1).root
 const m=relocate(p,['layout','children',0],['layout','children',1,'children'],0)
 assert.deepEqual(m.path,['layout','children',0,'children',0])
 assert.equal(getAt(m.root,m.path).type,'container')
})
