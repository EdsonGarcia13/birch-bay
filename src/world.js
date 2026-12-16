import {expand,extra} from './archipelago.js';
import {cabinBlocks} from './craft.js';
import {doorTypes,variants,shapeFor,passThrough} from './pieces.js';
export const key=(x,y,z)=>x+','+y+','+z;
export const materialGroups={Terreno:['grass','sand','stone','wood','leaf','clay','snow'],Tesoros:['water','lava','diamond','gold','glass','brick','obsidian'],Cabaña:cabinBlocks,...Object.fromEntries(Object.entries(extra).map(([k,v])=>[k,Object.keys(v)]))};
export const materials=[...Object.values(materialGroups).flat(),...doorTypes,...variants];
export const worldLimit=160, buildTop=96;
export function canEdit([x,y,z]){return y>=0&&y<=buildTop&&Math.abs(x)<=worldLimit&&Math.abs(z)<=worldLimit;}
export const palette={...Object.assign({},...Object.values(extra)),grass:0x77b95a,sand:0xe5c489,stone:0x9fa8b4,wood:0xa6724b,leaf:0x478f63,clay:0xdd795d,snow:0xe8f4f5,water:0x38aee8,lava:0xff7529,diamond:0x42e5d5,gold:0xffcb56,glass:0xb2e7f1,brick:0xb85842,obsidian:0x514478,planks:0xd8a973,shingles:0x8e526c,window:0xc7986d,door:0xbc794d,fence:0xc4976a,lantern:0xffbd44,crate:0xb87643};
for(const name of doorTypes)palette[name]=palette.door;
for(const name of variants)palette[name]=palette[name.split("-")[0]];
export const spawn={x:0.5,y:3,z:10.5};
export function island(){
 const m=new Map(), set=(x,y,z,b)=>m.set(key(x,y,z),b);
 for(let x=-18;x<=18;x++)for(let z=-17;z<=17;z++){
  let edge=Math.hypot(x/17.8,z/15.5)+.072*Math.sin(x*.65)+.056*Math.cos(z*.77);
  if(edge>1.07)continue;
  const hill=Math.max(0,Math.round(4-Math.hypot(x+7,z+7)*.53));
  let h=edge>.87?1:edge>.76?2:2+hill;
  for(let y=-2;y<=h;y++)set(x,y,z,y===h?(edge>.83?'sand':h>=5?'stone':'grass'):y<h-1?'stone':'wood');
 }
 const surface=(x,z)=>{for(let y=7;y>=0;y--)if(m.has(key(x,y,z)))return y;return 0};
 for(const [x,z] of [[-6,6],[-8,1],[-10,-3],[-3,-8],[5,3],[9,-1],[8,-7],[2,-10],[-12,3],[11,5]]){
  const y=surface(x,z);for(let a=1;a<=4;a++)set(x,y+a,z,'wood');
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=3;c<=5;c++)if(Math.abs(a)+Math.abs(b)+(c===5?1:0)<3 && !(a===0&&b===0&&c===3))set(x+a,y+c,z+b,'leaf');
 }
 for(let y=3;y<=6;y++){set(-2,y,-3,'stone');set(2,y,-3,'stone')}
 for(let x=-2;x<=2;x++)set(x,6,-3,'stone');
 set(-1,7,-3,'stone');set(0,7,-3,'clay');set(1,7,-3,'stone');
 for(let z=2;z<=9;z++)if(z%2===0) set(0,2,z,'sand');
 // The little lighthouse and boardwalk are on the opposite shore.
 for(let z=-11;z<=-6;z++)for(let x=9;x<=10;x++)set(x,2,z,'wood');
 for(let y=2;y<=7;y++)for(let x=10;x<=12;x++)for(let z=-12;z<=-10;z++){
  if(x===11&&z===-10&&y<5)continue;
  const rim=x!==11||z!==-11;
  if(y===2||y===7||rim)set(x,y,z,y===7||y===4?'clay':y===6?'snow':'stone');
 }
 set(11,8,-11,'clay');
 const originalLand=new Set();for(const k of m.keys()){const [x,,z]=k.split(',');originalLand.add(x+','+z);}
 for(let x=-41;x<=41;x++)for(let z=-30;z<=30;z++){
  if(originalLand.has(x+','+z))continue;
  const meadow=Math.hypot((x-25)/16,(z+1)/17), cove=Math.hypot((x+25)/16,(z+5)/16), south=Math.hypot(x/13,(z-19)/10);
  const edge=Math.min(meadow,cove,south)+.055*Math.sin(z*.62+x*.46);
  if(edge>1)continue;
  const h=edge>.83?1:2+(cove<.52?Math.round((.52-cove)*9):0);
  for(let y=-2;y<=h;y++)set(x,y,z,y===h?(edge>.8?'sand':cove<.48?'obsidian':'grass'):'stone');
 }
 for(const [a,b] of [[-19,-13],[13,19]])for(let x=a;x<=b;x++)for(let z=0;z<=1;z++)if(!m.has(key(x,2,z)))set(x,2,z,'wood');
 // A colorful crystal garden and a safe decorative lava bowl.
 for(const [x,z] of [[-28,-7],[-24,-9],[-21,-4],[-29,1]]){
  const h=topBlock(m,x,z);set(x,h+1,z,'diamond');if(x%2===0)set(x,h+2,z,'diamond');
 }
 for(let x=-29;x<=-25;x++)for(let z=-4;z<=0;z++){
  const rim=x===-29||x===-25||z===-4||z===0;
  set(x,4,z,rim?'obsidian':'lava');
 }
 for(let x=23;x<=27;x++)for(let z=8;z<=12;z++){
  const rim=x===23||x===27||z===8||z===12;
  set(x,2,z,rim?'stone':'water');
 }
 expand(set);
 return m;
}
export function topBlock(world,x,z){
 for(let y=buildTop;y>=-2;y--){const b=world.get(key(x,y,z));if(b&&b!=='water'&&b!=='lava')return y;}
 return -3;
}
export function grid(x,y,z){return [Math.floor(x),Math.floor(y),Math.floor(z)]}
export function trace(world,p,d,reach=7){
 let cell=grid(p.x,p.y,p.z),prev=cell;
 for(let t=.04;t<=reach;t+=.04){const x=p.x+d.x*t,y=p.y+d.y*t,z=p.z+d.z*t,next=grid(x,y,z);
 if(next.some((a,i)=>a!==cell[i])){prev=cell;cell=next;}
 const b=world.get(key(...cell));if(prev!==cell&&b&&contains(b,cell,x,y,z))return {cell,prev,distance:t};}
 return null;
}
function contains(b,[x,y,z],px,py,pz){
 return shapeFor(b).some(([a,d,e,A,D,E])=>px>=x+a&&px<=x+A&&py>=y+d&&py<=y+D&&pz>=z+e&&pz<=z+E);
}
export function overlaps(p,[x,y,z],b){
 if(passThrough(b))return false;
 return shapeFor(b).some(([a,d,e,A,D,E])=>p.x+.27>x+a&&p.x-.27<x+A&&p.y+1.66>y+d&&p.y<y+D&&p.z+.27>z+e&&p.z-.27<z+E);
}
export function collides(world,p){
 for(let x=Math.floor(p.x-.27);x<=Math.floor(p.x+.27);x++)
 for(let z=Math.floor(p.z-.27);z<=Math.floor(p.z+.27);z++)
 for(let y=Math.floor(p.y+.001);y<=Math.floor(p.y+1.659);y++)
 {const b=world.get(key(x,y,z));if(b&&overlaps(p,[x,y,z],b))return true;}
 return false;
}
export function readSave(storage){
 try{const data=JSON.parse(storage.getItem('birch-bay-v1')||'{}');return Object.fromEntries(Object.entries(data).filter(([k,v])=>/^-?\d{1,3},-?\d{1,3},-?\d{1,3}$/.test(k)&&canEdit(k.split(",").map(Number))&&(v===null||materials.includes(v))));}catch{return {}}
}
