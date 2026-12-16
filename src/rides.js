import {models} from './adventure.js';
import {key,collides,worldLimit,topBlock} from './world.js';
const pair=fn=>[-1,1].flatMap(fn);
const dark=0x292534, cream=0xffefcd, wood=0x904d35, tan=0xe5a662;
function beast(body,face,ears,tail,details=[],height=1){
 const parts=[[0,.91,0,1.5,.8,.75,body],[.76,1.32,0,.65,.65,.69,face],[1.12,1.23,0,.24,.29,.49,cream],[1.25,1.31,0,.09,.12,.23,dark],
 ...pair(s=>[[.95,1.43,.35*s,.105,.12,.035,dark],[.62,1.68,.24*s,.2,ears,.18,body],
 ...[-.49,.49].map(x=>[x,.31,s*.24,.23,.62,.22,face])]),[-.98,1,0,.58,.27,.29,tail],...details];
 return parts.map(([x,y,z,w,h,d,c])=>[x,y*height,z,w,h*height,d,c]);
}
const hull=(color,trim)=>[[0,.13,0,2.85,.3,1.37,wood],[0,.29,0,2.8,.09,1.2,tan],
 ...pair(s=>[[0,.34,s*.68,3,.48,.15,color],[0,.61,s*.68,3,.1,.17,trim],[1.64,.41,s*.39,.44,.46,.16,color],[-1.44,.35,0,.14,.53,1.36,color]]),
 [1.68,.3,0,.6,.34,.76,color],[1.94,.52,0,.14,.36,.72,trim],[-.57,.49,0,.45,.18,1.25,tan]];
export const rides={
 horse:['Caballo','🐴',1.7,models.horse],fox:['Zorro','🦊',1.9,beast(0xe97430,0xf58b36,.4,0xeb732b,[[-1.32,1,0,.32,.28,.29,cream]],.85)],
 tiger:['Tigre','🐯',2.1,beast(0xf6952c,0xf7932a,.23,0xe46e29,[-.56,-.21,.14,.49].map(x=>[x,1.03,0,.115,.62,.765,dark]))],
 bear:['Oso polar','🐻‍❄️',1.35,beast(0xf2f6ff,0xe2edf2,.23,cream,[],1.14)],
 deer:['Venado','🦌',1.8,beast(0xaa6039,0xbb7b4a,.2,cream,pair(s=>[[.68,2,s*.22,.1,.75,.12,tan],[.53,2.1,s*.22,.4,.11,.12,tan],[.4,2.22,s*.22,.11,.32,.12,tan]]),1.1)],
 panda:['Panda','🐼',1.3,beast(0xfff2e0,0xfff9f0,.18,dark,[[.32,.88,0,.39,.85,.78,dark],...pair(s=>[[.66,1.71,s*.26,.28,.25,.24,dark],[.9,1.42,s*.35,.25,.24,.04,dark],[-.47,.36,s*.26,.27,.71,.26,dark],[.44,.36,s*.26,.27,.71,.26,dark]])])],
 llama:['Llama','🦙',1.55,models.horse.map(([x,y,z,w,h,d,c],i)=>[x,i>=2&&i<9&&i!==4?y+.35:y,z,w,i===1?h+.7:h,d,i===3?0xe47666:c===0xa66541?cream:c]).concat([[0,1.17,0,.7,.29,.66,0xe95557],[0,1.24,0,.23,.21,.68,0xffda66]])],
 dragon:['Dragón','🐲',1.55,models.dragon],
 boat:['Bote','🛶',8,[...hull(0xad5f38,0xffcd77),...pair(s=>[[0,.48,s*.92,.15,.17,.85,tan],[0,.37,s*1.42,.34,.12,.55,wood]])]],
 sail:['Velero','⛵',12,[...hull(0x247685,cream),[.72,1.86,0,.12,3.13,.12,wood],[.46,3.38,0,.56,.27,.09,0xef5142],...Array.from({length:6},(_,i)=>[.72,.96+(5-i)*.37,0,.11,.38,.52+i*.31,i%3===1?0xfc6651:cream])]],
 speed:['Lancha','🚤',18,[...hull(0xe14832,cream),[.95,.66,0,.95,.18,1.4,cream],[.55,.97,0,.16,.47,1.22,0x80deef],[-1.67,.31,0,.4,.74,.6,0x345063]]]
};
export const ship=k=>['boat','speed','sail'].includes(k);
export const seaLevel=1.13;
export function afloat(world,x,z){
 if(Math.max(Math.abs(x),Math.abs(z))>=worldLimit-2)return false;
 for(let i=Math.floor(x-1.42);i<=Math.floor(x+1.42);i++)
 for(let j=Math.floor(z-1.42);j<=Math.floor(z+1.42);j++)
 for(let y=1;y<=2;y++){
  const b=world.get(key(i,y,j));if(b&&b!=='water')return false;
 }
 return true;
}
function clearChannel(world,x,z,heading){
 for(let t=.125;t<=12;t+=.125)if(!afloat(world,x-Math.sin(heading)*t,z-Math.cos(heading)*t))return false;
 return true;
}
export function launch(world,p,yaw){
 for(let r=0;r<=56;r++){
  const n=Math.max(1,Math.ceil(r*3));
  for(let i=0;i<n;i++){
   const a=yaw+i*2*Math.PI/n,x=p.x-r*Math.sin(a),z=p.z-r*Math.cos(a);
   if(!afloat(world,x,z))continue;
   // Prefer a clear channel and point the bow away from the beach.
   for(const turn of [0,1,-1,2,-2,3,-3,4]){
    const heading=yaw+turn*Math.PI/4;
    if(clearChannel(world,x,z,heading))
     return {x,y:seaLevel,z,heading};
   }
  }
 }
}
export function sail(world,p,dt,x,z,yaw,speed){
 const scale=dt*speed/Math.max(1,Math.hypot(x,z));
 const dx=scale*(x*Math.cos(yaw)-z*Math.sin(yaw)),dz=scale*(-z*Math.cos(yaw)-x*Math.sin(yaw));
 if(afloat(world,p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
 else if(dx&&afloat(world,p.x+dx,p.z))p.x+=dx;
 else if(dz&&afloat(world,p.x,p.z+dz))p.z+=dz;
 p.y=seaLevel;
}
export function shore(world,p){
 for(let r=1;r<=6;r++)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.floor(p.x+r*Math.cos(a))+.5,z=Math.floor(p.z+r*Math.sin(a))+.5;
  const y=topBlock(world,Math.floor(x),Math.floor(z))+1;
  if(y>=2&&y<=5&&!collides(world,{x,y,z}))return {x,y,z};
 }
}
export const rider=[[0,0,0,.48,.65,.48,0x18899a],[0,.58,0,.49,.5,.5,0xd89663],[-.15,.65,0,.27,.42,.52,0x4b3141],[0,.88,0,.56,.15,.58,0xfda931],[.23,.82,0,.47,.1,.56,0xf9cb61],
 ...pair(s=>[[.17,.04,s*.31,.46,.18,.15,0xecaa72],[.06,-.31,s*.4,.34,.5,.18,0x283f62]])];
