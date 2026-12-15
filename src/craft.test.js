import test from 'node:test';
import assert from 'node:assert/strict';
import {craftKey,readCraft,makeCraft,harvest} from './craft.js';
import {trace,collides,readSave,key} from './world.js';

test('crafting spends ingredients once and keeps the recipe unlocked',()=>{
 const starter=readCraft({getItem:()=>null});
 const next=makeCraft(starter,'door');
 assert.equal(starter.stock.wood,10);
 assert.equal(next.stock.wood,8);
 assert.deepEqual(next.unlocked,['door']);
 assert.strictEqual(makeCraft(next,'door'),next);
 assert.deepEqual(readCraft({getItem:k=>k===craftKey?JSON.stringify(next):null}),next);
});
test('diamonds gathered from a block can unlock a toy sword',()=>{
 const starter=readCraft();
 assert.strictEqual(makeCraft(starter,'diamond sword'),starter);
 const next=makeCraft(harvest(starter,'diamond'),'diamond sword');
 assert.equal(next.stock.diamond,0);
 assert.deepEqual(next.unlocked,['diamond sword']);
});
test('a closed door blocks the middle of its opening; opening it clears the passage',()=>{
 const p={x:.5,y:1,z:.18},world=new Map();
 for(const part of ['bottom','top'])world.set(key(0,part==='bottom'?1:2,0),'door-x-shut-'+part);
 assert.equal(collides(world,p),true);
 for(const part of ['bottom','top'])world.set(key(0,part==='bottom'?1:2,0),'door-x-open-'+part);
 assert.equal(collides(world,p),false);
 assert.equal(collides(world,{...p,x:.12}),true);
});
test('aiming checks actual geometry of a door, not its whole cell',()=>{
 const world=new Map([['0,1,0','door-x-open-bottom'],['0,1,-2','stone']]);
 const origin={x:.5,y:1.5,z:1.5},dir={x:0,y:0,z:-1};
 assert.deepEqual(trace(world,origin,dir).cell,[0,1,-2]);
 assert.deepEqual(trace(world,{...origin,x:.15},dir).cell,[0,1,0]);
});
test('new house pieces and old saved builds load together',()=>{
 const data={'0,3,0':'stone','1,3,0':'door-x-open-bottom','1,4,0':'door-x-open-top','2,3,0':'window-z','3,3,0':'lantern'};
 assert.deepEqual(readSave({getItem:()=>JSON.stringify(data)}),data);
});
