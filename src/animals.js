import {rides} from './rides.js';
import {topBlock} from './world.js';
const critters=[
 ['sheep',2,6],['pig',-4,8],['chicken',5,8],['cow',24,4],['sheep',28,-3],['pig',23,7],['chicken',30,4],['cow',-19,7],['pig',-22,4],['fox',-2,6],['horse',4,5],['deer',-5,0],['bear',5,-76],['fox',83,-44],['llama',92,55],['tiger',-84,48],['panda',-88,54],['deer',-82,121],['horse',25,2],['panda',-9,7]
];
const styles={
 sheep:[0xf1e9cb,0x71614d,.88,.71,.58],pig:[0xe7a0a9,0xe3939e,.75,.58,.52],cow:[0x85594b,0x624334,.93,.81,.62],chicken:[0xfff2d7,0xf7ead4,.41,.39,.34]
};
export function animalModels(){
 return critters.map(([species,x,z],id)=>{
  if(rides[species])return {id,species,x,z,parts:rides[species][3]};
  const [color,head,l,h,w]=styles[species], foot=species==='chicken'?.22:.34;
  const parts=[[0,foot+h*.5,0,l,h,w,color],[l*.55,foot+h*.78,0,h*.57,h*.57,w*.72,head],
   [l*.68,foot+h*.78-h*.04,w*.36,h*.10,h*.10,.045,0x372c38],[l*.68,foot+h*.78-h*.04,-w*.36,h*.10,h*.10,.045,0x372c38]];
  for(const a of [-1,1])for(const b of [-1,1])if(species!=='chicken'||a===1)parts.push([a*l*.28,foot*.5,b*w*.28,foot*.44,foot,foot*.44,species==='chicken'?0xe5aa37:head]);
  if(species==='cow'){parts.push([l*.58,foot+h*1.12,w*.23,.1,.2,.1,0xebdda7],[l*.58,foot+h*1.12,-w*.23,.1,.2,.1,0xebdda7],[0,foot+h*.68,w*.505,l*.35,h*.44,.035,0xf6edda])}
  if(species==='pig')parts.push([l*.84,foot+h*.69,0,.16,.21,w*.44,0xc97288]);
  if(species==='chicken')parts.push([l*.87,foot+h*.68,0,.14,.10,.15,0xf9b534],[l*.56,foot+h*1.13,0,.10,.13,.085,0xdd6357]);
  return {id,species,x,z,parts};
 });
}
export function animalPose(animal,world,seconds){
 let a=seconds*.65+animal.id*2.7;
 let x=animal.x+.5+Math.cos(a)*.9,z=animal.z+.5+Math.sin(a)*.9;
 let y=topBlock(world,Math.floor(x),Math.floor(z))+1;
 const home=topBlock(world,animal.x,animal.z)+1;
 if(y<2||Math.abs(y-home)>.1){x=animal.x+.5;z=animal.z+.5;y=home;}
 return {x,y,z,dir:Math.sin(a)>0?-1:1};
}
