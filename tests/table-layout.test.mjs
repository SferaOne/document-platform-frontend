import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initialPayload} from '../lib/model.mjs'
import {tableWidthMm,scaleColumns,columnGridStyle,spanColumns,enclosingTable,availableWidthForNode} from '../lib/table-layout.mjs'
import {setProperty,propertyGroups} from '../lib/property-editor.mjs'

test('row preview maps column widths to horizontal CSS grid tracks',()=>{
 assert.equal(columnGridStyle([30,80,40]).gridTemplateColumns,'minmax(0, 30fr) minmax(0, 80fr) minmax(0, 40fr)')
 const vue=readFileSync(new URL('../components/VisualUnit.vue', import.meta.url),'utf8')
 assert.match(vue,/class="table-cell-track"/)
 assert.match(vue,/:style="kind==='row'\?rowGridStyle:\{\}"/)
 const css=readFileSync(new URL('../assets/css/main.css', import.meta.url),'utf8')
 assert.match(css,/V3\.3\.2[\s\S]*?\.u-row > \.unit-slots > \.visual-slot \{[\s\S]*?display:grid/)
})
test('colSpan takes multiple tracks and table lookup finds its ancestor',()=>{
 const root=initialPayload()
 root.layout.children.push({type:'table',columnWidthsMm:[30,60,40],rows:[{cells:[{colSpan:2,children:[]},{children:[]}]}]})
 assert.equal(spanColumns(root.layout.children[0].rows[0].cells[0]),2)
 assert.deepEqual(enclosingTable(root,['layout','children',0,'rows',0,'cells',0]).columnWidthsMm,[30,60,40])
})
test('table physical width updates proportionally and sums accurately',()=>{
 assert.equal(tableWidthMm({columnWidthsMm:[45,90,45]}),180)
 const updated=scaleColumns([50,80,30],180)
 assert.equal(updated.reduce((s,w)=>s+w,0),180)
 assert.throws(()=>scaleColumns([10,-1],100))
})
test('table align is stored in format and exposed to typed property inspector',()=>{
 const table={type:'table',columnWidthsMm:[50,50],format:{paddingMm:1}}
 const centered=setProperty(table,['format','align'],'center')
 assert.equal(centered.format.align,'center')
 assert.equal(table.format.align,undefined)
 const groups=propertyGroups(table)
 assert.ok(groups.some(g=>g.name==='Таблица'))
})
test('available table width respects canvas margins and explicit container width',()=>{
 const root=initialPayload()
 root.canvas.margins={leftMm:15,rightMm:15,topMm:15,bottomMm:15}
 root.layout.children.push({type:'container',format:{widthMm:90},children:[{type:'table',columnWidthsMm:[40,40],rows:[]}]})
 assert.equal(availableWidthForNode(root,['layout','children',0,'children',0]),90)
 assert.equal(availableWidthForNode(root,['layout']),180)
})
