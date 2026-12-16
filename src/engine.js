import {rides,ship,launch,sail,shore,rider} from './rides.js';
import {islands} from './archipelago.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
function figure(parts){
 const geometries=parts.map(([x,y,z,w,h,d,c])=>{
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z),color=new T.Color(c),colors=[];
  for(let i=0;i<24;i++){
   const shade=[.88,.63,1,.56,.93,.75][Math.floor(i/4)];
   colors.push(color.r*shade,color.g*shade,color.b*shade);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
 });
 const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
 return new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true}));
}
import * as T from 'three';
import {doorInfo,fullBlock,shapeFor} from './pieces.js';

import {canvasRenderer} from './canvas';
import {resetMotion,queueJump,stepPlayer} from './motion';
import {models,creatureNames,hitCreature} from './adventure.js';
import {animalModels,animalPose} from './animals';
import {getStars,starLocations,touchesStar,starStorageKey,totalStars} from './explore';
import {key,island,materials,palette,spawn,trace,collides,overlaps,readSave,canEdit,worldLimit,buildTop,topBlock} from './world.js';
const faces=[
 [[1,0,0],[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],.87],
 [[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],.72],
 [[0,1,0],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],1.05],
 [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],.61],
 [[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],.93],
 [[0,0,-1],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],.77]
];
function noise(x,y,z){return ((Math.sin(x*12.9898+y*7.233+z*34.165)*43758.5453)%1+1)%1}
const tileCount=materials.length+1;
function atlas(){
 const c=document.createElement('canvas');c.width=tileCount*16;c.height=16;const a=c.getContext('2d');
 for(let i=0;i<tileCount;i++)for(let x=0;x<16;x++)for(let y=0;y<16;y++){
  const name=materials[i];
  let base=i===materials.length?(y<3+Math.floor(noise(x,0,5)*3)?0x79bd48:0x9c6d44):name==='grass'?0x8cc84d:name==='water'&&((y+Math.floor(x/4))%7===0)?0x92defa:name==='lava'&&noise(x>>1,y>>1,9)>.62?0xffcf55:name==='diamond'&&noise(x>>2,y>>2,9)>.48?0xc8ffed:name==='glass'&&(x<2||y<2||y===x)?0xe3fcfc:palette[name];
  if(name==='planks')base=y%5===0||((x+((y/5|0)%2)*4)%11===0)?0x946439:base;
  if(name==='shingles')base=y%5===0||((x+((y/5|0)%2)*4)%7===0)?0x67344d:base;
  if(name?.startsWith('window'))base=x<2||x>13||y<2||y>13||x===7||y===7?0xa87349:(x+y===12||x+y===13?0xe6bd8b:base);
  if(name==='crate')base=x<2||x>13||y<2||y>13||Math.abs(x-y)<2?0x9c5c32:base;
  if(name==='lantern')base=x<2||x>13||y<2||y>13?0xa35326:0xffdc64;
  if(name?.startsWith('door-'))base=y%15===0||x%5===0?0x8c5232:(name.endsWith('bottom')&&x>10&&y>10?0xf8c25d:base);
  if(name==='books')base=y%8===0||y%8===7?0x834032:[0x397265,0xc04f3f,0xe9b950,0x468ca2,0xa65437][(Math.floor(x/3)+(y>>3))%5];
  if(name==='brick'&&(y%5===0||(x+(y/5|0)*4)%8===0))base=0xe5a683;
  if(name==='tiles'&&(y%8===0||x%8===0))base=0xc5e7df;
  if(name==='cactus'&&x%4===0)base=0x457635;

  let v=.9+noise(x,y,i)*.2;
  if(['ruby','emerald','amethyst','blossom','coral','leaf','pine'].includes(name))v*=.79+.48*noise(x>>1,y>>1,9);
  if(i===3&&x%5===0)v*=.76;
  if(name==='grass')v*=.94+.11*noise(x>>1,y>>1,9);
  if(i===2&&(y%7===0||(x+(y>7?4:0))%8===0))v*=.89;
  a.fillStyle='rgb('+[base>>16,base>>8&255,base&255].map(n=>Math.min(255,Math.round(n*v))).join(',')+')';a.fillRect(i*16+x,y,1,1);
 }
 const t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;t.colorSpace=T.SRGBColorSpace;return t;
}
export function boot(mount,notify){
 const scene=new T.Scene();scene.background=new T.Color('#b0bdf4');scene.fog=new T.Fog('#cbe8f3',36,89);
 const cam=new T.PerspectiveCamera(69,1,.065,135);cam.rotation.order='YXZ';
 const world=island(), chunks=new Map(), drawn=new Map();let revision=0;
 const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power'});
 const gl=context?new T.WebGLRenderer({canvas,context}):canvasRenderer(drawn,palette);if(context)gl.setPixelRatio(Math.min(devicePixelRatio,1.25));mount.append(gl.domElement);
 let saved=true;let storage;try{storage=localStorage}catch{};const diff=readSave(storage);for(const [k,v] of Object.entries(diff)){if(v)world.set(k,v);else world.delete(k)}
 const history=[],ceilings=new Map();
 const section=(x,z)=>Math.floor(x/8)+':'+Math.floor(z/8);
 function raise(x,y,z){const k=section(x,z);if((ceilings.get(k)??-3)<y)ceilings.set(k,y)}
 const tiles=atlas(), blockMat=new T.MeshBasicMaterial({map:tiles,vertexColors:true});
 function chunk(cx,cz){
  const ck=cx+':'+cz, old=chunks.get(ck);if(old){old.geometry.dispose();scene.remove(old)}
  const pos=[],uv=[],col=[],draw=[];
  for(let x=cx*8;x<cx*8+8;x++)for(let z=cz*8;z<cz*8+8;z++)for(let y=-2;y<=(ceilings.get(ck)??-3);y++){
   const b=world.get(key(x,y,z));if(!b)continue;
   const boxes=shapeFor(b), solid=fullBlock(b);
   for(const [lx,ly,lz,hx,hy,hz] of boxes)faces.forEach(([n,verts,shade],f)=>{
    if(solid&&fullBlock(world.get(key(x+n[0],y+n[1],z+n[2]))))return;
    const vs=solid?verts:verts.map(([a,d,e])=>[a?hx:lx,d?hy:ly,e?hz:lz]);
    const ix=b==='grass'&&f!==2?materials.length:materials.indexOf(b);
    const shadeAbove=f===2&&(world.has(key(x,y+2,z))||world.has(key(x,y+3,z))||world.has(key(x+1,y+4,z-1))||world.has(key(x+1,y+5,z-1)));
    const k=(.93+noise(x,y,z)*.14)*(shadeAbove?.73:1); if(!context){draw.push([x,y,z,n,vs,shade*k,b,f!==2]);return;} const uvs=[[0,0],[1,0],[1,1],[0,1]];
    for(const j of [0,1,2,0,2,3]){
     const [a,d,e]=vs[j];pos.push(x+a,y+d,z+e);uv.push((ix+(uvs[j][0]?.97:.03))/tileCount,uvs[j][1]?.97:.03);col.push(shade*k,shade*k,shade*k);
    }
   });
  }
  if(!context){if(draw.length)drawn.set(ck,draw);else drawn.delete(ck);revision++;return;}
  if(!pos.length){chunks.delete(ck);return}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const ob=new T.Mesh(g,blockMat);chunks.set(ck,ob);scene.add(ob);
 }
 for(const k of world.keys())raise(...k.split(',').map(Number));
 for(const k of ceilings.keys())chunk(...k.split(':').map(Number));
 const waterCanvas=document.createElement('canvas');waterCanvas.width=waterCanvas.height=64;const ctx=waterCanvas.getContext('2d');ctx.fillStyle='#259ed0';ctx.fillRect(0,0,64,64);for(let i=0;i<35;i++){ctx.fillStyle=i%3===0?'#75c4ee':'#439ed9';ctx.fillRect(noise(i,2,3)*64,noise(i,8,1)*64,5+noise(i,9,1)*14,1.4)}
 const waves=new T.CanvasTexture(waterCanvas);waves.wrapS=waves.wrapT=T.RepeatWrapping;waves.repeat.set(52,52);waves.magFilter=T.NearestFilter;waves.colorSpace=T.SRGBColorSpace;
 const sea=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshBasicMaterial({map:waves}));sea.rotation.x=-Math.PI/2;sea.position.y=1.13;scene.add(sea);
 const boxes=new T.BoxGeometry(1,1,1),cloudMat=new T.MeshBasicMaterial({color:'#edf0ff',fog:false});for(const [x,z,y,k] of [[-30,-35,16,1],[10,-38,18,1.3],[29,-18,14,1],[-25,25,15,1.1],[2,35,17,1.4],[44,11,19,1]]){
  for(const [dx,dy,s] of [[0,0,5],[3,0,5],[1,1,5]]){const o=new T.Mesh(boxes,cloudMat);o.position.set(x+dx*k,y+dy*k,z);o.scale.set(s*k,k,2.8*k);scene.add(o)}
 }
 const animals=animalModels(), hiddenPets=new Set(), animalViews=context?animals.map(a=>{
  const model=figure(a.parts);scene.add(model);return model;
 }):null;
 const avatar=figure(rider);scene.add(avatar);
 const shadowGeometry=new T.CircleGeometry(.56,12).rotateX(-Math.PI/2);
 const shadowMat=new T.MeshBasicMaterial({color:0x223328,transparent:true,opacity:.22,depthWrite:false});
 const shadows=animals.map(()=>{const m=new T.Mesh(shadowGeometry,shadowMat);scene.add(m);return m;});
 const sky=new T.Mesh(new T.SphereGeometry(124,28,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:new T.Color(0x4197ed)},horizon:{value:new T.Color(0xfff4d9)}},
  vertexShader:'varying float h; void main(){h=position.y/124.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float h; uniform vec3 horizon,zenith; void main(){gl_FragColor=vec4(mix(horizon,zenith,pow(clamp(h*1.45,0.,1.),0.55)),1.);\n#include <colorspace_fragment>\n}'
 }));sky.renderOrder=-10;scene.add(sky);
 function sunset(on){
  sky.material.uniforms.zenith.value.setHex(on?0x705399:0x4197ed);
  sky.material.uniforms.horizon.value.setHex(on?0xffb473:0xfff4d9);
  scene.fog.color.setHex(on?0xf3b2a1:0xcbe8f3);
  cloudMat.color.setHex(on?0xffd1aa:0xffffff);
  blockMat.color.setHex(on?0xffc9b0:0xffffff);
  sea.material.color.setHex(on?0xde98bc:0xffffff);
  sun.position.y=on?7:17;
 }
 let pets=[], nextPetFrame=0, activeTime=0;
 const sun=new T.Mesh(boxes,new T.MeshBasicMaterial({color:'#fff1b8',fog:false}));sun.position.set(22,17,-40);sun.scale.setScalar(4.2);sun.rotation.z=.16;scene.add(sun);
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.008,1.008,1.008)), new T.LineBasicMaterial({color:'#fff5cb'}));outline.visible=false;scene.add(outline);
 const found=getStars(storage), stars=starLocations(world), gemGeo=new T.OctahedronGeometry(.39), gemMat=new T.MeshBasicMaterial({color:'#ffe365'});
 const gemObjects=stars.map(star=>{const o=new T.Mesh(gemGeo,gemMat);o.position.set(star.x,star.y,star.z);o.visible=!found.has(star.id);scene.add(o);return o;});
 notify('',null,found.size);
 const player={...spawn}, motion={};resetMotion(motion);let yaw=-.16,pitch=-.195,paused=false,sel='grass',mx=0,mz=0,flying=false,vertical=0,lift=0,frame,when=performance.now();
 const dir=new T.Vector3(), origin=new T.Vector3(),keys=new Set();let brush=1;
 const summons=[], shots=[], fragments=[], petReacts=new Map();let riding=null,lastShot=-10,lastSwing=-10;
 function newEntity(kind,x,y,z,hp=0,parts=models[kind]){
  const e={kind,x,y,z,hp,parts,dir:1};
  if(context){e.mesh=figure(parts);scene.add(e.mesh);}return e;
 }
 function removeEntity(list,e){
  const i=list.indexOf(e);if(i>=0)list.splice(i,1);
  if(e.mesh){scene.remove(e.mesh);e.mesh.material.dispose();e.mesh.geometry.dispose();}
  revision++;
 }
 function leave(){
  if(!riding)return;
  if(ship(riding.kind)){
   const land=shore(world,player);
   if(land)Object.assign(player,land);
   else {
    const sideX=player.x+Math.cos(yaw)*2.3,sideZ=player.z-Math.sin(yaw)*2.3;
    if(!collides(world,{x:sideX,y:1.16,z:sideZ}))Object.assign(player,{x:sideX,y:1.16,z:sideZ});
   }
  }else{
   // Park the mount next to the player, even if travel returns to the same spawn point.
   for(const offset of [Math.PI/2,-Math.PI/2,Math.PI,0]){
    const x=player.x+Math.sin(yaw+offset)*2.8,z=player.z+Math.cos(yaw+offset)*2.8;
    const y=topBlock(world,Math.floor(x),Math.floor(z))+1;
    if(y<2||y>player.y+2||collides(world,{x,y,z}))continue;
    Object.assign(riding,{x,y,z});break;
   }
  }
  if(riding.kind==='dragon'){flying=false;vertical=0}
  riding=null;resetMotion(motion);notify('A pie',null,null,flying,null,null);
 }
 function board(e){
  riding=e;flying=e.kind==='dragon';vertical=0;lift=flying?.35:0;
  Object.assign(player,{x:e.x,y:e.y,z:e.z});resetMotion(motion);
  pitch=ship(e.kind)?-.365:-.29;
  notify(rides[e.kind][0]+' · Arrastra para girar',null,null,flying,null,e.kind);
 }
 function summon(kind){
  const ride=rides[kind],target=kind==='mossling'||kind==='pebble';
  if(!target&&!ride)return;
  if(target&&summons.filter(e=>e.hp).length>=6){notify('Ya hay seis criaturas');return;}
  let pos;
  if(ship(kind))pos=launch(world,player,yaw);
  else if(kind==='dragon')pos={...player,y:Math.max(2,player.y)};
  else if(!target&&ship(riding?.kind))pos=shore(world,player);
  else for(const n of target?[3,4.5,2.3]:[0,1,2,3,4]){
   const x=player.x-Math.sin(yaw)*n,z=player.z-Math.cos(yaw)*n,y=topBlock(world,Math.floor(x),Math.floor(z))+1;
   if(y<2||Math.max(Math.abs(x),Math.abs(z))>worldLimit||collides(world,{x,y,z})||target&&Math.abs(y-player.y)>3)continue;
   pos={x,y,z};break;
  }
  if(!pos){notify(ship(kind)?'Acércate al mar':'Busca terreno libre o usa el mapa');return;}
  if(ride){
   leave();
   const previous=summons.find(e=>e.kind===kind);
   if(previous)removeEntity(summons,previous);
  }
  const e=newEntity(kind,pos.x,pos.y,pos.z,target?(kind==='pebble'?3:2):0,ride?.[3]??models[kind]);
  summons.push(e);revision++;
  if(ride){if(pos.heading!==undefined)yaw=pos.heading;board(e)}else notify('Apareció '+creatureNames[kind]);
 }
 function mountRide(){
  if(riding){leave();return}
  const near=[...summons.filter(e=>!e.hp),...pets.filter(p=>rides[p.species]&&!hiddenPets.has(p.id))]
    .map(e=>[e,Math.hypot(e.x-player.x,e.y-player.y,e.z-player.z)]).sort((a,b)=>a[1]-b[1])[0];
  if(!near||near[1]>5.5){notify('Acércate a una montura o invoca una');return;}
  let e=near[0];
  if(e.species){
   hiddenPets.add(e.id);
   e=newEntity(e.species,e.x,e.y,e.z,0,e.parts);
   summons.push(e);
  }
  board(e);
 }
 function dismiss(){
  leave();hiddenPets.clear();
  for(const e of [...summons])removeEntity(summons,e);
  for(const e of [...shots])removeEntity(shots,e);
  notify('Se retiraron las invocaciones');
 }
 function travel(index){
  leave();flying=false;vertical=lift=0;
  if(!index)home();
  else{
   const {x,z}=islands[index];
   const y=topBlock(world,x,z+6)+1;
   Object.assign(player,{x:x+.5,y:Math.max(2,y),z:z+6.5});
   while(collides(world,player)&&player.y<buildTop+2)player.y++;
   resetMotion(motion);yaw=0;pitch=-.23;
  }
  notify(islands[index].name,null,null,false,null,null);
 }
 function position(){return {...player,yaw}}
 function burst(x,y,z,color,count=7){
  for(let i=0;i<count;i++){
   if(fragments.length>=50)removeEntity(fragments,fragments[0]);
   const part=newEntity('spark',x,y,z,0,[[0,0,0,.13,.13,.13,color]]);
   const a=i*2.399;part.velocity=new T.Vector3(Math.cos(a)*(1.1+i*.12),1.5+i*.17,Math.sin(a)*(1.1+i*.12));
   part.life=.36+i*.021;fragments.push(part);
  }
  revision++;
 }
 function damage(target,n,source){
  target.hp=Math.max(0,target.hp-n);
  burst(target.x,target.y+.85,target.z,0xffd66d,target.hp?7:13);
  const title=creatureNames[target.kind];
  if(!target.hp){notify(title+' vencido');removeEntity(summons,target);return;}
  target.flashUntil=activeTime+.23;
  target.waitUntil=activeTime+.63;
  const dx=target.x-source.x,dz=target.z-source.z,len=Math.hypot(dx,dz)||1;
  const x=target.x+dx/len*.52,z=target.z+dz/len*.52;
  const y=topBlock(world,Math.floor(x),Math.floor(z))+1;
  if(y>=2&&Math.abs(y-target.y)<.2&&!collides(world,{x,y,z})){target.x=x;target.z=z;}
  notify(title+' · '+target.hp+' puntos');
 }
 function attack(tool){
  if(paused||activeTime-lastSwing<.26)return;
  lastSwing=activeTime;cam.getWorldDirection(dir);const start=cam.position;
  const block=trace(world,start,dir),wall=block?.distance??Infinity;
  const reach=tool==='hammer'?3.3:4;
  const target=hitCreature(start,dir,reach,summons,wall);
  if(target)damage(target,tool==='hammer'||tool==='diamond sword'?2:1,start);
  else if(!reactToPet(start,dir,reach,wall))notify(block&&wall<reach?'Usa Picar para quitar bloques':'Acércate a la criatura');
 }
 function reactToPet(from,direction,reach,wall){
  const targets=pets.filter(p=>!hiddenPets.has(p.id)).map(p=>({...p,hp:1,centerY:Math.max(...p.parts.map(piece=>piece[1]))*.6,radius:.58}));
  const pet=hitCreature(from,direction,reach,targets,wall);
  if(!pet)return false;
  const dx=pet.x-from.x,dz=pet.z-from.z,d=Math.hypot(dx,dz)||1;
  petReacts.set(pet.id,{until:activeTime+.42,dx:dx/d,dz:dz/d});
  burst(pet.x,pet.y+.73,pet.z,0xffe690,6);
  notify(pet.species[0].toUpperCase()+pet.species.slice(1)+' saltó sin lastimarse');
  return true;
 }
 function fire(){
  if(paused||riding?.kind!=='dragon'||activeTime-lastShot<.46)return;
  lastShot=activeTime;cam.getWorldDirection(dir);notify('¡Chispa!');
  const {x,y,z}=cam.position,e=newEntity('spark',x+dir.x*.6,y+dir.y*.6,z+dir.z*.6);
  e.velocity=dir.clone();e.life=1;shots.push(e);revision++;
 }
 function updateAdventure(dt){
  if(riding){riding.x=player.x;riding.y=player.y;riding.z=player.z;}
  for(const p of [...shots]){
   const step=dt*16, block=trace(world,p,p.velocity,step);
   const target=p.kind==='spark'&&hitCreature(p,p.velocity,step,summons,block?.distance??Infinity);
   if(target){damage(target,1,p);removeEntity(shots,p);continue;}
   if(p.kind==='spark'&&reactToPet(p,p.velocity,step,block?.distance??Infinity)){removeEntity(shots,p);continue;}
   if(block){if(p.kind==='spark')burst(p.x,p.y,p.z,0xffc65d,5);removeEntity(shots,p);continue;}
   p.x+=p.velocity.x*step;p.y+=p.velocity.y*step;p.z+=p.velocity.z*step;p.life-=dt;
   if(p.life<=0)removeEntity(shots,p);
  }
  for(const e of summons){
   if(!e.hp||activeTime<(e.waitUntil??0))continue;
   const dx=player.x-e.x,dz=player.z-e.z,n=Math.hypot(dx,dz);
   if(n<1.7&&e.kind==='mossling'&&Math.abs(e.y-player.y)<1.5){
    const puff=newEntity('puff',e.x,e.y+1.5,e.z);puff.velocity=new T.Vector3(0,.14,0);puff.life=.3;shots.push(puff);
    e.waitUntil=activeTime+3;notify('¡Una nube de Musguito!');continue;
   }
   if(n<1.9||n>5.5||Math.abs(e.y-player.y)>1.5)continue;
   const speed=dt*(e.kind==='mossling'?1.0:.48),x=e.x+dx/n*speed,z=e.z+dz/n*speed;
   const y=topBlock(world,Math.floor(x),Math.floor(z))+1;
   if(y>=2&&Math.abs(y-e.y)<.2&&!collides(world,{x,y,z})){e.x=x;e.z=z;e.dir=dx<0?-1:1;revision++;}
  }
  for(const f of [...fragments]){
   f.x+=f.velocity.x*dt;f.y+=f.velocity.y*dt;f.z+=f.velocity.z*dt;f.velocity.y-=7.5*dt;
   f.life-=dt;if(f.life<=0)removeEntity(fragments,f);
  }
  for(const p of [...summons,...shots,...fragments])if(p.mesh){
   const bob=ship(p.kind)?.065*Math.sin(activeTime*2.6):p===riding&&p.kind==='dragon'?.08*Math.sin(activeTime*3):0;
   p.mesh.position.set(p.x,p.y+bob,p.z);p.mesh.visible=!rides[p.kind]||p===riding||Math.hypot(p.x-player.x,p.y-player.y,p.z-player.z)>1.24;
   if(p===riding)p.mesh.rotation.y=yaw+Math.PI/2;
   if(p.flashUntil)p.mesh.material.color.setHex(activeTime<p.flashUntil?0xff9045:0xffffff);
  }

 }
 let resized=true;function resize(){resized=true;const w=mount.clientWidth,h=mount.clientHeight||1;cam.aspect=w/h;cam.updateProjectionMatrix();gl.setSize(w,h)}
 const ro=new ResizeObserver(resize);ro.observe(mount);resize();
 function home(){Object.assign(player,spawn);for(let y=3;y<buildTop+2&&collides(world,player);y++)player.y=y+1;resetMotion(motion);yaw=-.16;pitch=-.195}
 home();
 function aim(){cam.getWorldDirection(dir);origin.copy(cam.position);return trace(world,origin,dir,riding?13:8)}
 function select(b){if(materials.includes(b))sel=b;}
 function fly(){
  if(paused)return;
  if(riding){notify('Baja de la montura para cambiar de modo');return;}
  flying=!flying;vertical=0;lift=flying?.27:0;
  resetMotion(motion);notify(flying?'Vuelo activado':'Vuelo desactivado',null,null,flying);
 }
 function setVertical(v){vertical=flying&&!paused?v:0;}
 function applyBlocks(changes,remember=true){
  if(remember){
   history.push(changes.map(([p])=>[p,world.get(key(...p))??null]));
   if(history.length>80)history.shift();
  }
  const rebuild=new Set();
  for(const [[x,y,z],block] of changes){
   const k=key(x,y,z);diff[k]=block;
   if(block){world.set(k,block);raise(x,y,z)}else world.delete(k);
   for(const [a,b] of [[x,z],[x-1,z],[x+1,z],[x,z-1],[x,z+1]])rebuild.add(Math.floor(a/8)+':'+Math.floor(b/8));
  }
  try{storage.setItem('birch-bay-v1',JSON.stringify(diff));saved=true}catch{saved=false;}
  for(const k of rebuild)chunk(...k.split(':').map(Number));
  return true;
 }
 function undo(){
  const changes=history.at(-1);
  if(!changes){notify('Sin cambios para deshacer');return}
  if(changes.some(([cell,b])=>b&&overlaps(player,cell,b))){notify('Retrocede un poco');return}
  history.pop();applyBlocks(changes,false);notify(saved?'Cambio deshecho':'Sin espacio para guardar');
 }
 function act(action){
  if(paused)return;const h=aim();
  if(!h){notify('Apunta a un bloque');return;}
  const p=action==='place'?h.prev:h.cell;
  const target=world.get(key(...h.cell)),door=doorInfo(target),[x,y,z]=p;
  if(!canEdit(p)){notify(action==='break'?'Base protegida':'Prueba en otro lugar');return;}
  if(action==='use'&&!door){notify('Apunta a una puerta');return;}
  let changes;
  if(action==='place'){
   if(world.has(key(...p))){notify('Prueba en otro lugar');return;}
   if(sel==='door'){
    const top=[x,y+1,z], axis=Math.abs(dir.z)>=Math.abs(dir.x)?'x':'z', prefix='door-'+axis+'-shut-';
    changes=[[p,prefix+'bottom'],[top,prefix+'top']];
    if(!canEdit(top)||world.has(key(...top))){notify('Deja dos espacios de alto');return;}
   }else{const acrossZ=['fence','window'].includes(sel)&&Math.abs(dir.x)>Math.abs(dir.z);changes=[[p,sel+(acrossZ?'-z':'')]];}
  }else if(door){
   const [,axis,state,end]=door,low=end==='top'?y-1:y, prefix='door-'+axis+'-'+(state==='open'?'shut':'open')+'-';
   const pair=[x,end==='top'?y-1:y+1,z], match='door-'+axis+'-'+state+'-'+(end==='top'?'bottom':'top');
   if(world.get(key(...pair))===match){
    changes=[[[x,low,z],action==='use'?prefix+'bottom':null],[[x,low+1,z],action==='use'?prefix+'top':null]];
   }else changes=[[p,action==='use'?prefix+end:null]];
  }else changes=[[p,null]];
  if(brush>1&&action==='place'&&sel!=='door'){
   const axes=p.map((v,i)=>v===h.cell[i]?i:-1).filter(i=>i>=0);
   if(axes.length===2)for(let a=-(brush>>1);a<=brush>>1;a++)for(let b=-(brush>>1);b<=brush>>1;b++){
    if(!a&&!b)continue;
    const q=[...p];q[axes[0]]+=a;q[axes[1]]+=b;
    if(canEdit(q)&&!world.has(key(...q))&&!overlaps(player,q,changes[0][1]))changes.push([q,changes[0][1]]);
   }
  }
  if(changes.some(([cell,block])=>block&&overlaps(player,cell,block))){notify('Retrocede un poco');return;}
  if(!applyBlocks(changes))return;
  if(action==='break')burst(x+.5,y+.5,z+.5,palette[target]??0xcfaf78,11);
  const msg=action==='use'?(door[2]==='open'?'Puerta cerrada':'Puerta abierta'):action==='break'?'Bloque eliminado':changes.length>2?changes.length+' bloques colocados':'Bloque colocado';
  notify(saved?msg:msg+' · No se pudo guardar');
 }
 function onKey(e){if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Key[EQFR]|Digit[1-7])$/.test(e.code)&&!paused){
   e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='Space'&&!flying)queueJump(motion);if(e.code==='KeyF')fly();
   if(e.code==='KeyE')act('place');if(e.code==='KeyQ')act('break');if(e.code==='KeyR')act('use');
   if(e.code.startsWith('Digit'))notify('',materials[Number(e.code.slice(-1))-1]);
 }}
 function offKey(e){keys.delete(e.code)}
 function clear(){keys.clear();mx=0;mz=0;vertical=0;lift=0;motion.jumpFor=0}
 addEventListener('keydown',onKey);addEventListener('keyup',offKey);addEventListener('blur',clear);
 function loop(t){
  const dt=Math.min(.032,(t-when)/1000);when=t;
  if(paused&&!resized){frame=requestAnimationFrame(loop);return}
  resized=false;
  if(!paused){
   const x=mx+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
   const z=mz+(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
   const climb=(keys.has('Space')?1:0)-((keys.has('ShiftLeft')||keys.has('ShiftRight'))?1:0);
   const kind=riding?.kind;
   if(ship(kind))sail(world,player,dt,x,z,yaw,rides[kind][2]);
   else {
    const speed=riding?rides[kind][2]:1;
    const flight=flying?{vertical:Math.max(-1,Math.min(1,vertical+climb+(lift>0?1:0)))}:null;
    for(let i=0;i<2;i++)stepPlayer(player,motion,world,dt*.5,x,z,yaw,flight,speed);
    if(player.y<1.13){player.y=1.13;motion.speedY=0;motion.groundFor=.12}
   }
   player.x=Math.min(worldLimit,Math.max(-worldLimit,player.x));
   player.z=Math.min(worldLimit,Math.max(-worldLimit,player.z));
   lift=Math.max(0,lift-dt);activeTime+=dt;updateAdventure(dt);
   for(const gem of stars)if(!found.has(gem.id)&&touchesStar(player,gem)){
    found.add(gem.id);gemObjects[gem.id].visible=false;revision++;
    try{storage.setItem(starStorageKey,JSON.stringify([...found]));}catch{}
    notify(found.size===totalStars?'¡Encontraste todas las estrellas!':'¡Estrella encontrada!',null,found.size);
   }
  }
  cam.position.set(player.x,player.y+(riding?2.23:1.48),player.z);
  cam.rotation.set(riding?Math.min(pitch,.08):pitch,yaw,0,'YXZ');
  avatar.visible=!!riding;
  if(riding){
   const boat=ship(riding.kind);
   const reverse=cam.getWorldDirection(dir).negate();
   const side=boat?.30:.24;
   reverse.x+=Math.cos(yaw)*side;reverse.z-=Math.sin(yaw)*side;
   reverse.normalize();
   const distance=boat?6.8:5.35,block=trace(world,cam.position,reverse,distance);
   const back=block?Math.max(0,block.distance-.24):distance;
   cam.position.addScaledVector(reverse,back);
   avatar.visible=riding.mesh?riding.mesh.visible=back>1.2:false;
   avatar.rotation.y=yaw+Math.PI/2;
   avatar.position.set(player.x,player.y+(boat?.96:riding.kind==='dragon'?1.32:riding.kind==='fox'?1.4:1.6),player.z);
  }
  sky.position.copy(cam.position);sun.position.set(player.x+22,sun.position.y,player.z-40);
  cam.updateMatrixWorld();
  const hit=aim();outline.visible=!!hit&&!paused;if(hit)outline.position.set(hit.cell[0]+.5,hit.cell[1]+.5,hit.cell[2]+.5);
  if(!pets.length||(!paused&&activeTime>=nextPetFrame)){
   nextPetFrame=activeTime+.10;pets=animals.map(a=>{
    const pose=animalPose(a,world,activeTime),react=petReacts.get(a.id);
    let hop=0;
    if(react&&activeTime<react.until){hop=Math.sin((react.until-activeTime)/.42*Math.PI);pose.x+=react.dx*.44*hop;pose.z+=react.dz*.44*hop;pose.y+=.28*hop;}
    else if(react)petReacts.delete(a.id);
    return {...pose,hop,id:a.id,species:a.species,parts:a.parts};
   });
   if(animalViews)for(let i=0;i<pets.length;i++){const p=pets[i];const visible=!hiddenPets.has(p.id)&&Math.hypot(player.x-p.x,player.z-p.z)<50;
    shadows[i].visible=animalViews[i].visible=visible;
    shadows[i].position.set(p.x,p.y+.012,p.z);
    animalViews[i].position.set(p.x,p.y+Math.abs(Math.sin(activeTime*4+i))*.035,p.z);animalViews[i].rotation.y=p.dir<0?Math.PI:0;}
  }
  waves.offset.x=t*.000008;
  if(context){for(let i=0;i<stars.length;i++)if(gemObjects[i].visible){gemObjects[i].rotation.y=t*.002;gemObjects[i].position.y=stars[i].y+Math.sin(t*.004+i)*.10;}gl.render(scene,cam);}
  else gl.render(cam,hit,t,revision,stars.filter(star=>!found.has(star.id)),[...pets.filter(p=>!hiddenPets.has(p.id)),...(riding?[{...riding,y:riding.y+(ship(riding.kind)?.96:1.55),parts:rider}]:[]),...summons.filter(e=>e!==riding||cam.position.distanceTo(e)>1.2).map(e=>activeTime<(e.flashUntil??0)?{...e,parts:e.parts.map(p=>[...p.slice(0,6),0xffcb77])}:e),...shots,...fragments]);frame=requestAnimationFrame(loop);
 }
 frame=requestAnimationFrame(loop);
 return {act,undo,position,travel,sunset,setBrush:n=>brush=n,select,home,fly,setVertical,summon,mountRide,dismiss,attack,fire,move:(x,z)=>{mx=x;mz=z},look:(x,y)=>{yaw-=x*.005;pitch=Math.max(-1.47,Math.min(1.47,pitch-y*.005));},jump:()=>{if(!paused)queueJump(motion)},pause:(p)=>{paused=p;clear();},destroy:()=>{cancelAnimationFrame(frame);ro.disconnect();removeEventListener('keydown',onKey);removeEventListener('keyup',offKey);removeEventListener('blur',clear);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});tiles.dispose();waves.dispose();gl.dispose();gl.domElement.remove();}};
}
