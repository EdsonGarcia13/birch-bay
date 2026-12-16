import test from 'node:test';
import assert from 'node:assert/strict';
import {key} from './world.js';
import {queueJump,resetMotion,stepPlayer,activatesOnPress} from './motion.js';
import {getStars,starLocations,touchesStar,totalStars} from './explore.js';
const ground=()=>{const w=new Map();for(let x=-5;x<=5;x++)for(let z=-14;z<=5;z++)w.set(key(x,0,z),'grass');return w};
test('second touch can trigger jump independently of joystick',()=>{
 assert.equal(activatesOnPress({pointerType:'touch',pointerId:9,isPrimary:false,button:0}),true);
 assert.equal(activatesOnPress({pointerType:'mouse',button:2}),false);
});
test('continuous movement plus jump clears one-block ledge and lands',()=>{
 const w=ground();for(let z=-8;z<=-2;z++)for(let x=-3;x<=3;x++)w.set(key(x,1,z),'stone');
 const p={x:.5,y:1,z:.5},m={};resetMotion(m);
 for(let i=0;i<10;i++)stepPlayer(p,m,w,1/60,0,.9,0);
 const before=p.z;queueJump(m);let maxY=p.y;
 for(let i=0;i<65;i++){stepPlayer(p,m,w,1/60,0,.9,0);maxY=Math.max(p.y,maxY)}
 assert.ok(maxY>2.4);assert.ok(p.z<before-3);assert.equal(p.y,2);
});
test('jump pressed shortly before landing is buffered',()=>{
 const w=ground(),p={x:.5,y:1.22,z:.5},m={};resetMotion(m);m.speedY=-3;queueJump(m);
 for(let i=0;i<12;i++)stepPlayer(p,m,w,1/60,0,1,0);
 assert.ok(p.y>1.45);assert.ok(p.z<.3);
});
test('star locations and saved discoveries are bounded',()=>{
 const st=starLocations(ground());assert.equal(st.length,totalStars);
 assert.ok(touchesStar({x:st[0].x,y:st[0].y-.8,z:st[0].z},st[0]));
 assert.deepEqual([...getStars({getItem:()=>JSON.stringify([0,0,5,14,"3"])})],[0,5]);
});
