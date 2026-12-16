import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {boot} from './engine';
import {materialGroups,palette} from './world';
import {islands,labels} from './archipelago.js';
import {rides,ship} from './rides.js';
import {creatureNames} from './adventure.js';

import {totalStars} from './explore';
import './style.css';
const symbols={
 hammer:'<path d="M6 20 15 8m-5-4 6-2 6 5-4 5-8-6z"/>',
 spark:'<path d="m14 2-3 7 7-2-5 6 7 2-8 1-2 6-2-7-6-2 6-2z"/>',
 jump:'<path d="M12 20V4m-7 7 7-7 7 7"/>',
 down:'<path d="M12 4v16m-7-7 7 7 7-7"/>',
 sword:'<path d="m5 20 4-4m-3-4 6 6m-3-3 9-9 3-3-1 6-8 7"/>',
 tool:'<path d="m3 9 9-5 9 5-9 5-9-5Zm3 2v8m12-8v8m-10-2h8"/>',
 door:'<path d="M5 21V4h13v17m-3-8h1M3 21h18"/>',
 wings:'<path d="M12 18C3 18 2 12 3 6l6 4 3 4 3-4 6-4c1 6 0 12-9 12Z"/>',
 break:'<path d="m5 20 13-13M5 8c5-4 10-4 15 1M15 5l4-2"/>',
 place:'<path d="m11 3 8 4v8l-8 5-8-5V7l8-4Zm-8 4 8 5 8-5m-8 5v8m10-5v7m-3-3h6"/>'
};
function Symbol({name}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{__html:symbols[name]}}/>}
const extraIcons={
 map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.5" ry="3.4"/><ellipse cx="9" cy="5.5" rx="2.6" ry="3.5"/><ellipse cx="15.5" cy="5.5" rx="2.6" ry="3.5"/><ellipse cx="20" cy="10" rx="2.5" ry="3.4"/><path d="M5 16Q12 4 19 16Q23 24 12 21Q1 24 5 16Z"/></g>',
 pause:'<path d="M7 5v14m10-14v14" stroke-width="5"/>',
 undo:'<path d="m8 4-6 6 6 6M2 10h12q8 0 7 10"/>',
 bag:'<path d="M8 6V3h8v3M4 20V10q0-4 4-4h8q4 0 4 4v10q0 2-2 2H6q-2 0-2-2zm4 1v-7h8v7M11 14v2"/>',
 boat:'<path d="M2 15h20l-4 6H6zM12 2v13M9 5l-5 7h5zm6 1v6h5z"/>',
 star:'<path fill="#ffce4a" stroke="#ffe89b" stroke-width="1.4" d="m12 1 3.4 7 7.6 1-5.5 5.6 1.3 7.4-6.8-3.6L5.2 22l1.3-7.4L1 9l7.6-1z"/>'
};
Object.assign(symbols,extraIcons);
function Tile({name}){
 const color='#'+palette[name].toString(16).padStart(6,'0');
 const grass=name==='grass';
 return <svg aria-hidden="true" viewBox="0 0 40 40" fill={color}>
  <path d="m20 1 18 9-18 10-18-10z" style={{filter:'brightness(1.18)'}}/>
  <g fill={grass?'#b1774b':color}>
  <path d="m2 10 18 10v19L2 29z"/><path d="m20 20 18-10v19L20 39z" style={{filter:'brightness(.69)'}}/>
  </g>
  {grass&&<><path d="M2 10l18 10v6l-6-3v3l-5-3v-4l-7-4z"/><path d="m20 20 18-10v7l-5 3v3l-5 3v-3l-8 4z" fill="#4e9241"/></>}
  <path d="m6 20 5 3v4l-5-3zm9 9 3 2v4l-3-2zm8-1 7-4v3l-7 4zm9-9 4-2v4l-4 2z" fill="#38232c" opacity=".22"/>
  <path d="m9 10 5-3 5 3-5 3zm10 3 3-2 4 2-3 2zm0-8 3-1 4 2-3 2z" fill="white" opacity=".24"/>
 </svg>
}
const names={inventory:'Mochila',pets:'Monturas y barcos',map:'Mapa de las islas',pause:'Pausa'};

function App(){
 const mount=useRef(null),engine=useRef(null),stick=useRef(null),knob=useRef(null),drag=useRef(null),timer=useRef(null),heightTouches=useRef(new Map()),hold=useRef(null);
 const [panel,open]=useState(''),[material,select]=useState('grass'),[hot,setHot]=useState(['grass','wood','stone','brick','glass']),[group,setGroup]=useState('Terreno');
 const [toast,message]=useState(''),[error,failed]=useState(false),[stars,score]=useState(0),[ride,setRide]=useState(null),[flying,setFlying]=useState(false),[toy,equip]=useState(''),[brush,size]=useState(1),[dusk,light]=useState(false),[locationInfo,track]=useState({x:.5,z:10.5,yaw:0}),[offline,cache]=useState(false);
 function choose(m){
  equip('');select(m);setHot(list=>list.includes(m)?list:[m,...list.slice(0,4)]);
  setGroup(Object.keys(materialGroups).find(k=>materialGroups[k].includes(m))??'Terreno');
  open('');
 }
 function stop(){clearInterval(hold.current);hold.current=null}
 useEffect(()=>{
  function notify(msg,block,count,flight,bag,mountKind){
   if(typeof count==='number')score(count);
   if(typeof flight==='boolean')setFlying(flight);
   if(mountKind!==undefined)setRide(mountKind);
   if(block)choose(block);
   if(msg){message(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>message(''),1550)}
  }
  try{engine.current=boot(mount.current,notify)}catch(e){console.error(e);failed(true)}
  const tick=setInterval(()=>{if(engine.current)track(engine.current.position())},350);
  if('serviceWorker'in navigator&&import.meta.env.PROD&&location.hostname!=='appassets.androidplatform.net')navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>cache(true)).catch(()=>{});
  function escape(e){if(e.key==='Escape'||e.detail==='back')open(v=>v?'':'pause')}
  const hide=()=>{if(document.hidden)open('pause')};
  window.addEventListener('keydown',escape);window.addEventListener('gameback',escape);document.addEventListener('visibilitychange',hide);window.addEventListener('blur',stop);
  return ()=>{stop();clearInterval(tick);clearTimeout(timer.current);engine.current?.destroy();window.removeEventListener('keydown',escape);window.removeEventListener('gameback',escape);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',hide)}
 },[]);
 useEffect(()=>{engine.current?.select(material)},[material]);
 useEffect(()=>{engine.current?.pause(!!panel);if(panel){stop();stick.current=null;drag.current=null;heightTouches.current.clear();if(knob.current)knob.current.style.transform=''}},[panel]);
 const game=()=>engine.current;
 const capture=e=>e.currentTarget.setPointerCapture(e.pointerId);
 const drive=(e,first=false)=>{
  if(first){if(stick.current!==null)return;capture(e);stick.current=e.pointerId}
  if(stick.current!==e.pointerId)return;
  const r=e.currentTarget.getBoundingClientRect(),rx=e.clientX-r.left-r.width/2,rz=e.clientY-r.top-r.height/2,n=Math.max(r.width*.31,Math.hypot(rx,rz));
  const x=Math.abs(rx/n)<.1?0:rx/n,z=Math.abs(rz/n)<.1?0:rz/n;
  game()?.move(x,-z);knob.current.style.transform='translate('+x*r.width*.27+'px,'+z*r.height*.27+'px)';
 };
 const release=e=>{if(stick.current===e.pointerId){stick.current=null;game()?.move(0,0);knob.current.style.transform=''}};
 const altitude=(e,v)=>{if(v){capture(e);heightTouches.current.set(e.pointerId,v)}else heightTouches.current.delete(e.pointerId);game()?.setVertical([...heightTouches.current.values()].reduce((a,b)=>a+b,0))};
 function act(action){
  if(action==='jump')game()?.jump();
  else if(action==='place'&&ride==='dragon')game()?.fire();
  else if(action==='place'&&toy)game()?.attack(toy);
  else game()?.act(action)
 }
 function press(e,action){
  if(e.button!==0)return;
  capture(e);stop();act(action);if(action!=='jump')hold.current=setInterval(()=>act(action),action==='place'&&ride==='dragon'?500:245)
 }
 function go(i){game().travel(i);track(game().position());open('')}
 const local=islands.find(a=>Math.hypot(a.x-locationInfo.x,a.z-locationInfo.z)<=a.r+3);
 const shipMode=ship(ride),item=ride==='dragon'?'spark':toy?(toy==='hammer'?'hammer':'sword'):'place';
 const titles={place:'Poner',break:'Picar',jump:'Saltar',spark:'Chispa',hammer:'Golpear',sword:'Golpear'};
 const groups=Object.keys(materialGroups);
 return <main className="game" aria-label="Birch Bay" onContextMenu={e=>e.preventDefault()}>
 <div className="world" ref={mount} onPointerDown={e=>{if(drag.current||e.button!==0)return;capture(e);drag.current=[e.pointerId,e.clientX,e.clientY]}} onPointerMove={e=>{const d=drag.current;if(!d||d[0]!==e.pointerId)return;game()?.look(e.clientX-d[1],e.clientY-d[2]);drag.current=[e.pointerId,e.clientX,e.clientY]}} onLostPointerCapture={e=>{if(drag.current?.[0]===e.pointerId)drag.current=null}}/>
 <header>
 <button className="brand" onClick={()=>open('map')}><Tile name="grass"/><span><b>Birch Bay</b><small>{local?.name==='Birch Bay'?'Isla central':local?.name??'Mar abierto'}</small></span></button>
 <nav>
 <div className="stars"><Symbol name="star"/>{stars}<small>/{totalStars}</small></div>
 <button onClick={()=>open('map')} aria-label="Mapa"><Symbol name="map"/><span>Mapa</span></button>
 <button className="mounts" onClick={()=>open('pets')} aria-label="Monturas y barcos"><Symbol name="paw"/><span>Monturas y barcos</span></button>
 <button onClick={()=>open('pause')} aria-label="Pausa"><Symbol name="pause"/></button>
 </nav></header>
 {<span className="reticle" aria-hidden="true"/>}
 {toast&&<div className="toast" role="status">{toast}</div>}
 <div className="left">
 <button className="flight" onClick={()=>ride?game()?.mountRide():game()?.fly()}>{ride?rides[ride][1]:<Symbol name="wings"/>}{shipMode?'Salir':ride?'Desmontar':flying?'Aterrizar':'Volar'}</button>
 <div className="joystick" aria-label="Arrastra para moverte" onPointerDown={e=>drive(e,true)} onPointerMove={e=>drive(e)} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}>
 {[0,90,180,270].map(d=><i key={d} style={{transform:'rotate('+d+'deg)'}}/>)}<span ref={knob}/></div></div>
 <aside className="dock">
 <div className="tools"><button onClick={()=>game()?.undo()} aria-label="Deshacer"><Symbol name="undo"/></button>
 <span>{toy?(toy==='hammer'?'Martillo':'Espada'):labels[material]} {brush>1&&!toy?brush+'×'+brush:''} <em>∞</em></span>
 <button onClick={()=>game()?.act('use')} aria-label="Usar puerta"><Symbol name="door"/></button></div>
 <div className="slots">{hot.map(m=><button key={m} aria-pressed={!toy&&m===material} aria-label={labels[m]} onClick={()=>choose(m)}><Tile name={m}/></button>)}<button className="bag" onClick={()=>open('inventory')} aria-label="Mochila"><Symbol name="bag"/></button></div>
 </aside>
 <div className="actions">
 {flying&&[1,-1].map(v=><button key={v} onPointerDown={e=>altitude(e,v)} onLostPointerCapture={e=>altitude(e,0)}><Symbol name={v>0?'jump':'down'}/>{v>0?'Subir':'Bajar'}</button>)}
 {(flying||shipMode?['break','place']:['jump','break','place']).map(a=>{const icon=a==='place'?item:a;return <button key={a} className={a} onPointerDown={e=>press(e,a)} onLostPointerCapture={stop} onPointerCancel={stop} onPointerUp={stop} onClick={e=>{if(!e.detail)act(a)}}><Symbol name={icon}/>{titles[icon]}</button>})}
 </div>
 {(panel||error)&&<div className="shade" onClick={e=>{if(e.target===e.currentTarget)open('')}}><section className={'sheet '+panel} role="dialog" aria-modal="true" aria-label={names[panel]}>
 <h2>{error?'No se pudo abrir el mundo':names[panel]}<button aria-label="Cerrar" onClick={()=>error?location.reload():open('')}>×</button></h2>
 {error&&<p>Actualiza Chrome o Android System WebView y vuelve a intentarlo.</p>}
 {panel==='inventory'&&<>
 <div className="row"><strong>Materiales ilimitados</strong><div className="row">{[1,3,5].map(n=><button key={n} aria-pressed={n===brush} onClick={()=>{size(n);game().setBrush(n)}}>{n}×{n}</button>)}</div></div>
 <div className="tabs">{groups.map(g=><button key={g} aria-pressed={g===group} onClick={()=>setGroup(g)}>{g}</button>)}</div>
 <div className="grid">{materialGroups[group].map(m=><button key={m} aria-pressed={!toy&&material===m} onClick={()=>choose(m)}><Tile name={m}/>{labels[m]}</button>)}</div>
 <p>Elige un bloque para equiparlo. El tamaño cambia cuántos colocas en cada toque.</p>
 </>}
 {panel==='pets'&&<>
 <div className="row"><strong>Animales</strong><button className="primary" onClick={()=>{game().mountRide();open('')}}>{ride?'Bajar':'Montar al más cercano'}</button></div>
 <div className="grid">{Object.keys(rides).filter(k=>!ship(k)).map(k=><button key={k} onClick={()=>{game().summon(k);open('')}}><b>{rides[k][1]}</b>{rides[k][0]}</button>)}</div>
 <h3>Barcos</h3>
 <div className="grid boats">{Object.keys(rides).filter(ship).map(k=><button key={k} onClick={()=>{game().summon(k);open('')}}><b>{rides[k][1]}</b>{rides[k][0]}</button>)}</div>
 <p>Al elegir un barco apareces a bordo en el mar más cercano. Arrastra para girar y usa el círculo para avanzar. Baja cerca de la costa para desembarcar.</p>
 <details><summary>Aventura y herramientas</summary><div className="tabs">{['mossling','pebble'].map(k=><button key={k} onClick={()=>{game().summon(k);open('')}}>{creatureNames[k]}</button>)}
 {['hammer','wood sword','diamond sword'].map((k,i)=><button key={k} onClick={()=>{equip(k);open('')}}>{['Martillo','Espada de madera','Espada de diamante'][i]}</button>)}
 <button onClick={()=>{game().dismiss();open('')}}>Retirar invocaciones</button></div></details>
 </>}
 {panel==='map'&&<>
 <div className="mapLayout"><div className="chart">{islands.map((a,i)=><button key={i} onClick={()=>go(i)} style={{left:50+a.x/3.2+'%',top:50+a.z/3.2+'%',width:Math.max(a.r*.67,12)+'%',backgroundColor:'#'+palette[a.ground].toString(16)}} aria-label={a.name}>{a.icon}</button>)}
 <span style={{left:50+locationInfo.x/3.2+'%',top:50+locationInfo.z/3.2+'%',transform:'translate(-50%,-50%) rotate('+(-locationInfo.yaw)+'rad)'}}>▲</span></div>
 <div className="list">{islands.map((a,i)=><button key={i} onClick={()=>go(i)}>{a.icon} {a.name}</button>)}</div></div>
 <p>Elige tu destino para viajar. Estás en X {Math.floor(locationInfo.x)} · Z {Math.floor(locationInfo.z)}.</p>
 </>}
 {panel==='pause'&&<>
 <div className="tabs"><button className="primary" onClick={()=>open('')}>Seguir jugando</button><button onClick={()=>go(0)}>Volver al inicio</button><button onClick={()=>{game().sunset(!dusk);light(!dusk);open('')}}>{dusk?'Día':'Atardecer'}</button></div>
 <h3>Cómo jugar</h3>
 <p>Arrastra el círculo izquierdo para moverte y desliza el otro dedo por el paisaje para mirar. Apunta con la cruz y mantén pulsado Poner o Picar. Usa el botón de puerta para abrirla o cerrarla.</p>
 <p>Invoca un animal o un barco en Monturas. Explora las islas y encuentra las {totalStars} estrellas. El dragón puede volar y lanzar chispas.</p>
 <p>Con teclado usa WASD, espacio para saltar o subir, Mayús para bajar, F para volar, E para construir, Q para picar y R para puertas.</p>
 <p>Las construcciones y estrellas se guardan en este dispositivo. {offline||location.hostname==='appassets.androidplatform.net'?'Puedes jugar sin conexión.':''}</p>
 </>}
 </section></div>}
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);