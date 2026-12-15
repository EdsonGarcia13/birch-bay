import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hitCreature,models} from './adventure.js';
const from={x:0,y:1,z:0},dir={x:0,y:0,z:-1};
const creature=z=>({kind:'mossling',x:0,y:0,z,hp:2});
test('adventure strikes choose the nearest challenger, not mounts',()=>{
 const rear=creature(-3),front=creature(-2),pony={kind:'horse',x:0,y:0,z:-1,hp:0};
 assert.equal(hitCreature(from,dir,4,[rear,pony,front]),front);
});
test('strikes respect block visibility, range and aim',()=>{
 const moss=creature(-3);
 assert.equal(hitCreature(from,dir,4,[moss],2),null);
 assert.equal(hitCreature(from,dir,2,[moss]),null);
 assert.equal(hitCreature(from,{x:1,y:0,z:0},4,[moss]),null);
 assert.equal(hitCreature(from,dir,4,[moss],4),moss);
});
test('original models stand apart and have distinct visual effects',()=>{
 assert.ok(models.dragon.length>models.pebble.length);
 assert.notDeepEqual(models.spark,models.puff);
});
