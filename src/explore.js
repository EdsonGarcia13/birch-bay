import {key} from './world.js';
export const totalStars=14;
export const starStorageKey='birch-bay-stars-v1';
const stops=[[1,7],[-5,5],[6,1],[0,-4],[-7,-8],[11,-9],[3,-80],[85,-45],[92,49],[6,88],[-86,50],[-91,-45],[88,-120],[-82,125]];
export function getStars(storage){
 try{const values=JSON.parse(storage.getItem(starStorageKey)||'[]');return new Set(Array.isArray(values)?values.filter(n=>Number.isInteger(n)&&n>=0&&n<totalStars):[]);}catch{return new Set()}
}
export function starLocations(world){
 return stops.map(([x,z],id)=>{
  let y=2;for(let k=22;k>=0;k--)if(world.has(key(x,k,z))){y=k+1;break}
  return {id,x:x+.5,y:y+.8,z:z+.5};
 });
}
export function touchesStar(player,star){
 return Math.hypot(player.x-star.x,player.z-star.z)<.8&&Math.abs(player.y+.65-star.y)<1;
}
