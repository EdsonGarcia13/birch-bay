const box=(x,y,z,w,h,d,c)=>[x,y,z,w,h,d,c];
const hide=0xa66541, mane=0x59352f, teal=0x238a7e, wing=0xaabeff, moss=0x82ad49, shade=0x465638;
export const models={
 horse:[box(0,.92,0,1.28,.68,.61,hide),box(.66,1.24,0,.42,.88,.44,hide),box(.93,1.58,0,.61,.37,.44,hide),box(.58,1.46,0,.17,.79,.49,mane),box(-.78,.91,0,.15,.65,.17,mane),box(.75,1.86,.14,.11,.24,.11,hide),box(.75,1.86,-.14,.11,.24,.11,hide),box(1,1.65,.225,.08,.08,.03,mane),box(1,1.65,-.225,.08,.08,.03,mane),...[-.43,.42].flatMap(x=>[-.22,.22].map(z=>box(x,.34,z,.19,.68,.17,hide)))],
 dragon:[box(0,.65,0,1.58,.85,.78,teal),box(1,1.05,0,.73,.62,.67,teal),box(1.36,.94,0,.45,.35,.58,0x45ae86),box(-1.09,.64,0,.82,.3,.27,teal),box(.94,1.48,.22,.16,.25,.15,wing),box(.94,1.48,-.22,.16,.25,.15,wing),box(1.19,1.14,.35,.11,.10,.04,0xfff2a1),box(1.19,1.14,-.35,.11,.10,.04,0xfff2a1),...[-1,1].flatMap(d=>[box(-.2,.98,d*.87,.93,.14,1.25,wing),box(-.44,.91,d*1.04,.51,.16,1.19,0x647cdb),box(.36,.34,d*.27,.29,.67,.25,teal),box(-.45,.33,d*.27,.29,.65,.25,teal)])],
 mossling:[box(0,.86,0,.70,.90,.66,moss),box(0,1.55,0,.79,.59,.73,moss),box(-.19,1.64,.376,.14,.12,.05,shade),box(.19,1.64,.376,.14,.12,.05,shade),box(0,1.43,.376,.22,.10,.05,shade),box(0,1.9,0,.20,.27,.24,0xbcea6f),...[-.22,.22].flatMap(x=>[-.21,.21].map(z=>box(x,.20,z,.34,.42,.35,shade)))],
 pebble:[box(0,.45,0,.95,.89,.83,0xa78aae),box(0,1.05,0,.76,.52,.70,0xc7a6c9),box(-.17,1.10,.36,.12,.11,.06,shade),box(.17,1.10,.36,.12,.11,.06,shade),box(-.55,.54,0,.22,.53,.44,0x8d758f),box(.55,.54,0,.22,.53,.44,0x8d758f)],
 puff:[box(0,0,0,.48,.35,.40,0xdafaba),box(.25,.10,0,.27,.23,.24,0xecffe4),box(-.25,.13,0,.22,.20,.21,0xe2ffc9)],
 spark:[box(0,0,0,.24,.24,.24,0xffb34b),box(-.16,0,0,.13,.13,.13,0xfff398)]
};
export const creatureNames={horse:'Pony',dragon:'Sky dragon',mossling:'Mossling',pebble:'Pebble golem'};
export function hitCreature(from,dir,distance,entities,wall=Infinity){
 let best=null,bestT=Math.min(distance,wall);
 for(const e of entities){if(!e.hp)continue;
  const dx=e.x-from.x,dy=e.y+(e.centerY??(e.kind==='mossling'?1:.67))-from.y,dz=e.z-from.z;
  const t=dx*dir.x+dy*dir.y+dz*dir.z;
  if(t>=0&&t<bestT&&dx*dx+dy*dy+dz*dz-t*t<(e.radius??.88)**2){best=e;bestT=t;}
 }
 return best;
}
