import test from 'node:test';
import assert from 'node:assert/strict';
import {island,materialGroups,palette,spawn,worldLimit,buildTop,topBlock,collides,readSave,key} from './world.js';
import {islands,labels} from './archipelago.js';
import {rides,ship,launch,sail,shore,afloat} from './rides.js';
import {stepPlayer,resetMotion} from './motion.js';
import {starLocations,totalStars} from './explore.js';
const world=island();
test('all 52 building materials are in the creative inventory without a crafting step',()=>{
 const blocks=Object.values(materialGroups).flat();
 assert.equal(new Set(blocks).size,52);
 for(const b of blocks){assert.ok(labels[b]);assert.ok(Number.isInteger(palette[b]))}
});
test('travel, treasure and launch sites work across the archipelago',()=>{
 assert.equal(islands.length,9);
 for(const {x,z} of islands){
  const p={x:x+.5,y:topBlock(world,x,z+6)+1,z:z+6.5};
  assert.ok(p.y>=2&&!collides(world,p));
  const start=launch(world,p,-.16);assert.ok(start&&afloat(world,start.x,start.z));
  const b={...start};
  for(let i=0;i<60;i++)sail(world,b,1/60,0,1,b.heading,8);
  assert.ok(Math.hypot(b.x-start.x,b.z-start.z)>7.9);
 }
 const gems=starLocations(world);assert.equal(gems.length,totalStars);
 for(const gem of gems)assert.ok(gem.y>2);
});
test('ships turn, reverse, stop before land and have different speeds',()=>{
 const map=new Map();
 for(let x=-20;x<=20;x++)map.set(key(x,1,-6),'sand');
 const p={x:.5,z:3,y:1.13};
 for(let i=0;i<60;i++)sail(map,p,1/60,0,1,0,18);
 assert.ok(p.z>=-3.6&&p.z< -3.1);
 assert.ok(shore(map,p).y===2);
 sail(map,p,.1,0,1,Math.PI/2,12);assert.ok(p.x<0);
 sail(map,p,.1,0,-1,0,18);assert.ok(p.z> -2);
 assert.equal(afloat(map,worldLimit,0),false);
 assert.deepEqual(Object.keys(rides).filter(ship).map(k=>rides[k][2]),[8,12,18]);
});
test('mounts clear one step and cannot pass through a higher wall',()=>{
 const w=new Map(),p={...spawn},m={};resetMotion(m);
 for(let z=-5;z<12;z++)for(let y=0;y<=(z<3?6:z<8?3:2);y++)w.set(key(0,y,z),'grass');
 for(let i=0;i<80;i++)stepPlayer(p,m,w,1/60,0,1,0,null,1.7);
 assert.ok(p.z>=3&&p.z<4&&p.y===4);
 assert.equal(Object.keys(rides).filter(k=>!ship(k)).length,8);
});
test('saves restore more than 5000 edits plus coordinates far from home',()=>{
 const edits={};
 for(let i=0;i<10000;i++)edits[key(i%100,4,Math.floor(i/100))]=i%2?'table':null;
 edits[key(-worldLimit,buildTop,worldLimit)]='ruby';
 assert.deepEqual(readSave({getItem:()=>JSON.stringify(edits)}),edits);
});
