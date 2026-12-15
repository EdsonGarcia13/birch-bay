// Unit-local boxes [min x,y,z,max x,y,z], shared by rendering, aiming and collision.
const cube=[[0,0,0,1,1,1]];
const fence=[[.41,0,.13,.59,1,.87],[0,.34,.42,1,.47,.58],[0,.68,.42,1,.81,.58]];
const doorParts={};
for(const axis of ['x','z'])for(const state of ['shut','open'])for(const end of ['bottom','top']){
 const across=(axis==='x')===(state==='shut');
 doorParts['door-'+axis+'-'+state+'-'+end]=across?[[0,0,.08,1,1,.21]]:[[.08,0,0,.21,1,1]];
}
export const doorTypes=Object.keys(doorParts);
export const doorInfo=block=>/^door-([xz])-(shut|open)-(bottom|top)$/.exec(block||'');
const window=[[0,0,.40,1,.13,.60],[0,.87,.40,1,1,.60],[0,.13,.40,.13,.87,.60],[.87,.13,.40,1,.87,.60],[.45,.13,.44,.55,.87,.56],[.13,.45,.44,.87,.55,.56]];
const rotate=boxes=>boxes.map(([x,y,z,X,Y,Z])=>[z,y,x,Z,Y,X]);
export const variants=['fence-z','window-z'];
const shapes={...doorParts,fence,window,'fence-z':rotate(fence),'window-z':rotate(window),lantern:[[.32,0,.32,.68,.60,.68]],crate:[[.07,0,.07,.93,.79,.93]]};
export const shapeFor=block=>shapes[block]??cube;
export const fullBlock=block=>block&&!shapes[block];
export const passThrough=block=>block==='water'||block==='lava';
