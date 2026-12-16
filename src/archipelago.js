// x and z are the island centres. Keep the old build zone intact.
export const islands=[
 {name:'Birch Bay',x:0,z:0,r:36,ground:'grass',icon:'🏡'},
 {name:'Cumbres de hielo',x:3,z:-80,r:26,ground:'snow',icon:'❄️'},
 {name:'Bosque de cerezo',x:85,z:-45,r:25,ground:'blossom',icon:'🌸'},
 {name:'Dunas del sol',x:92,z:49,r:32,ground:'sand',icon:'🌵'},
 {name:'Atolón coral',x:6,z:88,r:23,ground:'coral',icon:'🐚'},
 {name:'Selva esmeralda',x:-86,z:50,r:32,ground:'jungle',icon:'🌴'},
 {name:'Isla volcánica',x:-91,z:-53,r:27,ground:'obsidian',icon:'🌋'},
 {name:'Luna de amatista',x:88,z:-120,r:15,ground:'amethyst',icon:'💎'},
 {name:'Pinar boreal',x:-82,z:125,r:19,ground:'pine',icon:'🌲'}
];
const random=(x,z)=>Math.abs(Math.sin(x*99.3+z*31.7)*45621.9)%1;
export function expand(set){
 for(const {x:cx,z:cz,r,ground:g} of islands.slice(1)){
  for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
   const x=cx+u,z=cz+v,d=Math.hypot(u,v*1.1)/r+.048*Math.sin(x*.5)+.061*Math.cos(z*.37);
   if(d>1)continue;
   const mountain=g==='snow'||g==='obsidian',garden=['jungle','blossom','pine'].includes(g);
   const h=d>.84?1:2+Math.round(Math.max(0,.7-d)*(mountain?18:5));
   const top=d>.81?'sand':garden?'grass':g==='obsidian'&&d<.14?'lava':g;
   for(let y=-2;y<=h;y++)set(x,y,z,y===h?top:y<h-2?'stone':g==='sand'?'sandstone':'stone');
   if(d>.72||Math.abs(u)<3||Math.abs(v)<3||x%4||z%4)continue;
   const t=random(x,z);
   if(t<.38)continue;
   if(garden||g==='snow'||g==='coral'){
    const tall=g==='jungle'?7:g==='pine'?5:4,leaves=g==='coral'?'jungle':g==='snow'?'pine':g;
    for(let i=1;i<tall;i++)set(x,h+i,z,'wood');
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     if((i||j)&&g!=='coral')set(x+i,h+tall-1,z+j,leaves);
     set(x+i,h+tall,z+j,leaves);
     if(Math.abs(i)+Math.abs(j)<=1)set(x+i,h+tall+1,z+j,g==='snow'?'snow':leaves);
    }
    if(g==='coral')for(const k of [-2,2]){set(x+k,h+tall-1,z,leaves);set(x,h+tall-1,z+k,leaves)}
   }else for(let i=1;i<=1+Math.floor(t*3);i++)set(x,h+i,z,g==='sand'?'cactus':g==='amethyst'?'diamond':'ruby');
  }
 }
 // A little jetty on the southern beach.
 for(let z=30;z<38;z++)for(let x=-1;x<=1;x++)set(x,1,z,'planks');
 for(const x of [-1,1])for(const z of [31,36]){set(x,2,z,'wood');set(x,3,z,'lantern')}
}
export const extra={
 Bosque:{blossom:0xffabc6,pine:0x28664e,jungle:0x42ac62,cactus:0x7ca435,coral:0xfc846c,moss:0x97c450,bamboo:0xe2c771},
 Minas:{ruby:0xe94f64,amethyst:0x9565d4,emerald:0x29db91,copper:0xbd714d,marble:0xf6f3eb,basalt:0x474f64,sandstone:0xe9b768},
 Colores:{red:0xe84549,orange:0xf58e34,yellow:0xffd536,lime:0x90d439,cyan:0x35cad8,blue:0x3963c6,violet:0x8440b8,pink:0xed76a6,white:0xfaf7f0,black:0x272b3b},
 Hogar:{books:0xbc7440,table:0x955139,stool:0xd48e57,tiles:0x3d97a3,slab:0xacb2c6,step:0xb07a4a,planter:0xe87e54}
};
export const labels={
 grass:'Pasto',sand:'Arena',stone:'Piedra',wood:'Tronco',leaf:'Hojas',clay:'Arcilla',snow:'Nieve',water:'Agua',lava:'Lava',diamond:'Diamante',gold:'Oro',glass:'Cristal',brick:'Ladrillo',obsidian:'Obsidiana',
 planks:'Tablas',shingles:'Tejas',window:'Ventana',door:'Puerta',fence:'Valla',lantern:'Farol',crate:'Caja',
 blossom:'Cerezo',pine:'Pino',jungle:'Palma',cactus:'Cactus',coral:'Coral',moss:'Musgo',bamboo:'Bambú',
 ruby:'Rubí',amethyst:'Amatista',emerald:'Esmeralda',copper:'Cobre',marble:'Mármol',basalt:'Basalto',sandstone:'Arenisca',
 red:'Rojo',orange:'Naranja',yellow:'Amarillo',lime:'Lima',cyan:'Turquesa',blue:'Azul',violet:'Violeta',pink:'Rosa',white:'Blanco',black:'Negro',
 books:'Librero',table:'Mesa',stool:'Banco',tiles:'Azulejo',slab:'Losa',step:'Escalón',planter:'Maceta'
};
