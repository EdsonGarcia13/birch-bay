import test from 'node:test';
import assert from 'node:assert/strict';
import {island,spawn,key,trace,collides,readSave} from './world.js';
test('map repeatable, spawn safe and supported',()=>{const w=island();assert.deepEqual(w,island());assert.ok(w.size>75000 && w.size<250000);assert.equal(collides(w,spawn),false);assert.equal(collides(w,{...spawn,y:spawn.y-.01}),true)});
test('ray identifies the nearest block and the adjacent placement cell',()=>{const w=new Map([[key(0,0,0),'stone']]);const {distance,...hit}=trace(w,{x:.5,y:.5,z:2.5},{x:0,y:0,z:-1});assert.deepEqual(hit,{cell:[0,0,0],prev:[0,0,1]});assert.ok(Math.abs(distance-1.5)<.041)});
test('saved edits reject invalid IDs and material names',()=>{assert.deepEqual(readSave({getItem:()=>JSON.stringify({'1,3,1':'stone','1,3,2':null,bad:'grass','1,3,3':'unknown'})}),{'1,3,1':'stone','1,3,2':null});assert.deepEqual(readSave({getItem:()=>'{'}),{})});
