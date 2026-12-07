import test from 'node:test'
import assert from 'node:assert/strict'
import {propertyGroups,readProperty,setProperty,parseNumbers,updateRun,addRun,removeRun} from '../lib/property-editor.mjs'
import {factories} from '../lib/model.mjs'

test('property groups adapt to unit kinds and preserve original layout schema',()=>{
 const p=propertyGroups(factories.paragraph())
 assert.ok(p.some(g=>g.fields.some(f=>f.type==='runs')))
 assert.ok(propertyGroups(factories.table()).some(g=>g.fields.some(f=>f.path.join('.')==='columnWidthsMm')))
 assert.ok(propertyGroups(factories.if()).some(g=>g.fields.some(f=>f.type==='branches')))
 assert.ok(propertyGroups(factories.for()).some(g=>g.fields.some(f=>f.path.join('.')==='each')))
 assert.ok(propertyGroups(factories.include()).some(g=>g.fields.some(f=>f.path.join('.')==='with')))
 assert.ok(propertyGroups({children:[]}).some(g=>g.fields.some(f=>f.path.join('.')==='colSpan')))
})
test('immutable scalar edits do not discard extra properties',()=>{
 const node={type:'paragraph',format:{align:'left',custom:'retained'},content:[{value:'x'}],unknown:{foo:true}}
 const changed=setProperty(node,['format','spaceBeforeMm'],3.5)
 assert.equal(readProperty(changed,['format','spaceBeforeMm']),3.5)
 assert.equal(changed.format.custom,'retained')
 assert.deepEqual(changed.unknown,{foo:true})
 assert.equal(node.format.spaceBeforeMm,undefined)
 const deleted=setProperty(changed,['format','spaceBeforeMm'],undefined)
 assert.equal(deleted.format.spaceBeforeMm,undefined)
 assert.equal(changed.format.spaceBeforeMm,3.5)
})
test('run editing supports multiple runs without losing their styles',()=>{
 let node=factories.paragraph();node=addRun(node)
 node=updateRun(node,1,'style','underline',true)
 assert.equal(node.content[1].style.underline,true)
 assert.equal(node.content[0].style.fontSizePt,10)
 node=removeRun(node,0)
 assert.equal(node.content.length,1)
 assert.equal(node.content[0].style.underline,true)
})
test('column widths reject invalid entries',()=>{
 assert.deepEqual(parseNumbers('24, 36.5, 12'),[24,36.5,12])
 assert.throws(()=>parseNumbers('20, -5'))
 assert.throws(()=>parseNumbers('10,abc'))
})
