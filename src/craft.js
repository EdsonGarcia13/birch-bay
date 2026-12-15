export const craftKey='birch-bay-craft-v1';
export const stockNames=['wood','stone','sand','diamond'];
export const cabinBlocks=['planks','shingles','window','door','fence','lantern','crate'];
export const playItems=['wood sword','diamond sword'];
export const recipes=[
 ['planks','Cabin planks','🪵',{wood:1}],
 ['shingles','Roof shingles','🏠',{stone:2}],
 ['window','Framed window','🪟',{sand:2,wood:1}],
 ['door','Cabin door','🚪',{wood:2}],
 ['fence','Fence','🌿',{wood:2}],
 ['lantern','Lantern','🏮',{stone:1,sand:1}],
 ['crate','Wooden crate','📦',{wood:2}],
 ['wood sword','Wooden toy sword','🗡️',{wood:2}],
 ['diamond sword','Diamond toy sword','💎',{wood:1,diamond:1}],
].map(([id,label,icon,cost])=>({id,label,icon,cost}));
export const craftLabels=Object.fromEntries(recipes.map(r=>[r.id,r.label]));
const starter={wood:10,stone:4,sand:3,diamond:0};
export function readCraft(storage){
 try {
  const data=JSON.parse(storage.getItem(craftKey)||'null');
  if(!data)return {stock:{...starter},unlocked:[]};
  return {stock:Object.fromEntries(stockNames.map(k=>[k,Number.isSafeInteger(data.stock?.[k])?Math.max(0,Math.min(999,data.stock[k])):0])),unlocked:recipes.filter(r=>data.unlocked?.includes?.(r.id)).map(r=>r.id)};
 }catch{return {stock:{...starter},unlocked:[]}}
}
export function canCraft(state,recipe){return !state.unlocked.includes(recipe.id)&&Object.entries(recipe.cost).every(([k,n])=>state.stock[k]>=n);}
export function makeCraft(state,id){
 const recipe=recipes.find(r=>r.id===id);
 if(!recipe||!canCraft(state,recipe))return state;
 const stock={...state.stock};
 for(const [k,n] of Object.entries(recipe.cost))stock[k]-=n;
 return {stock,unlocked:[...state.unlocked,id]};
}
export function harvest(state,block){
 if(!stockNames.includes(block)||state.stock[block]>=999)return state;
 return {...state,stock:{...state.stock,[block]:state.stock[block]+1}};
}
