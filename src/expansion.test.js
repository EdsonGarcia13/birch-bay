import test from 'node:test';
import assert from 'node:assert/strict';
import {island,key,spawn,canEdit,collides,materials,readSave,topBlock} from './world.js';
import {queueJump,resetMotion,stepPlayer} from './motion.js';
import {animalModels,animalPose} from './animals.js';
test('larger island keeps spawn and supports building across both shores',()=>{
 const w=island();assert.ok(w.size>12000);assert.equal(collides(w,spawn),false);
 for(const x of [-28,28]){assert.ok(canEdit([x,5,0]));assert.ok(topBlock(w,x,0)>=1);}
 for(const block of ['water','lava','diamond','gold','glass'])assert.ok(materials.includes(block));
 const data={'0,4,1':'wood','-28,9,2':'diamond','21,4,3':'lava'};assert.deepEqual(readSave({getItem:()=>JSON.stringify(data)}),data);
});
test('flight ascends, steers, hovers, and descends',()=>{
 const p={...spawn}, m={};resetMotion(m);const w=island();
 for(let i=0;i<60;i++)stepPlayer(p,m,w,1/60,0,1,0,{vertical:1});
 assert.ok(p.y>10&&p.z<3);const y=p.y;
 for(let i=0;i<45;i++)stepPlayer(p,m,w,1/60,0,0,0,{vertical:0});assert.equal(p.y,y);
 for(let i=0;i<30;i++)stepPlayer(p,m,w,1/60,0,0,0,{vertical:-1});assert.ok(p.y<y-3);
});
test('animals have multiple silhouettes and stay above land',()=>{
 const a=animalModels(),w=island();assert.equal(new Set(a.map(v=>v.species)).size,4);
 for(const m of a)for(const t of [0,2,5,15]){const p=animalPose(m,w,t);assert.ok(p.y>=2);assert.ok(m.parts.length>=6);}
});
test('water and lava do not block the player',()=>{
 for(const block of ['water','lava'])assert.equal(collides(new Map([[key(0,2,0),block]]),{x:.5,y:2,z:.5}),false)
});
