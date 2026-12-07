import test from 'node:test';import assert from 'node:assert/strict';
import {propertyGroups,setProperty,readProperty} from '../lib/property-editor.mjs';
test('image placement controls are exposed without changing current nodes',()=>{
 const node={type:'image',src:'s3://bucket/key',format:{widthMm:30}};
 const fields=propertyGroups(node).flatMap(g=>g.fields);
 assert.ok(fields.some(f=>f.path.join('.')==='format.placement.mode'));
 assert.ok(fields.some(f=>f.path.join('.')==='format.placement.horizontal.offsetMm'));
 const updated=setProperty(node,['format','placement','layer'],'behind');
 assert.equal(readProperty(updated,['format','placement','layer']),'behind');
 assert.equal(node.format.placement,undefined);
});
