import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {boot} from './engine';
import {materialGroups,palette} from './world';
import {activatesOnPress} from './motion';
import {recipes,canCraft,cabinBlocks,playItems,craftLabels,stockNames} from './craft';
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
function Cube({name}){const color='#'+palette[name].toString(16).padStart(6,'0');return <svg aria-hidden="true" viewBox="0 0 40 40" fill={color}><path d="m20 3 16 8-16 9-16-9z"/><path d="m4 11 16 9v17L4 28z" style={{filter:'brightness(.83)'}}/><path d="m36 11-16 9v17l16-9z" style={{filter:'brightness(.65)'}}/><path d="m9 17 4 2v5l-4-2zm15 9 6-3v2l-6 3z" opacity=".19" fill="#fff"/></svg>}
function App(){
 const mount=useRef(null), engine=useRef(null), drag=useRef(null), stick=useRef(null), knob=useRef(null), timer=useRef(null),heightTouches=useRef(new Map());
 const [adventure,setAdventure]=useState(false),[ride,setRide]=useState(null),[drawer,setDrawer]=useState(false),[impact,setImpact]=useState(0);
 const [craftOpen,setCraftOpen]=useState(false),[bag,setBag]=useState({stock:{},unlocked:[]}),[toy,setToy]=useState(null),[swing,setSwing]=useState(0);
 const [material,setMaterial]=useState('grass'),[help,setHelp]=useState(false),[error,setError]=useState(false),[toast,setToast]=useState('Drag to look around'),[offline,setOffline]=useState(false),[stars,setStars]=useState(0),[flying,setFlying]=useState(false),[group,setGroup]=useState('Terrain');
 useEffect(()=>{
  const notify=(msg,block,count,flight,craftState)=>{if(craftState)setBag(craftState);if(typeof flight==='boolean')setFlying(flight);if(typeof count==='number')setStars(count);if(block){setMaterial(block);setGroup('Terrain');setToy(null);return}if(!msg)return;if(/ hit · | defeated!| startled · unharmed|^Block destroyed/.test(msg))setImpact(v=>v+1);setToast(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),1550);};
  let e;try{e=boot(mount.current,notify);engine.current=e;}catch(err){console.error(err);setError(true);}
  if('serviceWorker'in navigator&&import.meta.env.PROD){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>setOffline(true)).catch(()=>{});}
  return ()=>{clearTimeout(timer.current);e?.destroy();}
 },[]);
 useEffect(()=>{engine.current?.select(material);},[material]);
 useEffect(()=>{engine.current?.pause(help||craftOpen||adventure);if(help||craftOpen||adventure){stick.current=null;drag.current=null;heightTouches.current.clear();if(knob.current)knob.current.style.transform='';}},[help,craftOpen,adventure]);
 const capture=(e)=>{e.currentTarget.setPointerCapture(e.pointerId);};
 const drive=(e,first=false)=>{
  if(first){if(stick.current!==null)return;capture(e);stick.current=e.pointerId;}if(stick.current!==e.pointerId)return;
  const r=e.currentTarget.getBoundingClientRect(), rx=e.clientX-r.left-r.width/2, rz=e.clientY-r.top-r.height/2, n=Math.max(r.width*.31,Math.hypot(rx,rz));
  const x=Math.abs(rx/n)<.1?0:rx/n,z=Math.abs(rz/n)<.1?0:rz/n;
  engine.current?.move(x,-z);knob.current.style.transform='translate('+x*r.width*.27+'px,'+z*r.height*.27+'px)';
 };
 const altitude=(e,v)=>{
  if(!activatesOnPress(e))return;
  e.preventDefault();capture(e);
  heightTouches.current.set(e.pointerId,v);
  engine.current?.setVertical([...heightTouches.current.values()].reduce((a,b)=>a+b,0));
 };
 const releaseAltitude=e=>{
  heightTouches.current.delete(e.pointerId);
  engine.current?.setVertical([...heightTouches.current.values()].reduce((a,b)=>a+b,0));
 };
 const switchFlight=()=>{heightTouches.current.clear();engine.current?.fly();};
 const unlockedCabin=cabinBlocks.filter(b=>bag.unlocked.includes(b));
 const tray=name=>name==='Cabin'?unlockedCabin:materialGroups[name];
 const chooseGroup=name=>{setGroup(name);setToy(null);const tiles=tray(name);if(tiles.length&&!tiles.includes(material))setMaterial(tiles[0]);};
 const pickRecipe=(id,close)=>{
  if(close) setCraftOpen(false);
  if(playItems.includes(id)){setToy(id);setSwing(0);return;}
  setToy(null);setGroup('Cabin');setMaterial(id);
 };
 const onRecipe=recipe=>{
  if(bag.unlocked.includes(recipe.id)){pickRecipe(recipe.id,true);return;}
  if(engine.current?.craft(recipe.id)){
   pickRecipe(recipe.id,false);
  }
 };
 const runAction=(name,e)=>{
  if(name==='jump'){if(e.detail===0)engine.current?.jump();return;}
  if(name==='place'&&ride==='dragon'){engine.current?.fire();return;}
  if(name==='place'&&toy){setSwing(n=>n+1);engine.current?.attack(toy);return;}
  engine.current?.act(name);
 };
 const release=e=>{if(stick.current!==e.pointerId)return;stick.current=null;engine.current?.move(0,0);knob.current.style.transform='';};
 return <main className="game" aria-label="Birch Bay creative game">
 <div className="world" ref={mount} onPointerDown={e=>{if(drawer)setDrawer(false);if(drag.current||e.button!==0)return;capture(e);drag.current=[e.pointerId,e.clientX,e.clientY];}} onPointerMove={e=>{const d=drag.current;if(!d||d[0]!==e.pointerId)return;engine.current?.look(e.clientX-d[1],e.clientY-d[2]);drag.current=[e.pointerId,e.clientX,e.clientY];}} onPointerUp={e=>{if(drag.current?.[0]===e.pointerId)drag.current=null;}} onLostPointerCapture={e=>{if(drag.current?.[0]===e.pointerId)drag.current=null;}}/>
 <header className="brand"><img src="./icon.svg" alt=""/><div><h1>Birch Bay</h1><p>Creative Island</p></div></header>
 <button className="help" aria-label="How to play" onClick={()=>setHelp(true)}>?</button>
 {!error&&<><div className={'starScore '+(stars===totalStars?'complete':'')} aria-label={stars+' of '+totalStars+' stars found'}><span aria-hidden="true">★</span> {stars}/{totalStars}</div><button className="craftOpen" onClick={()=>setCraftOpen(true)}><Symbol name="tool"/>Craft</button><button className="craftOpen adventureOpen" onClick={()=>setAdventure(true)}>✦ Adventure</button><span key={impact} className={'reticle '+(impact?'impact':'')} aria-hidden="true">+</span>
 {ride&&<div className={'mountBadge '+ride} aria-label={ride==='horse'?'Riding pony':'Riding sky dragon'}>{ride==='horse'?'🐴':'🐲'}</div>}
 {toy&&ride!=='dragon'&&<div key={swing} className={'toy '+(toy==='diamond sword'?'diamond ':'')+(swing?'swing':'')} aria-hidden="true"><Symbol name={toy==='hammer'?'hammer':'sword'}/></div>}<div className={'toast '+(!toast?'hidden':'')} role="status">{toast}</div>
 <div className="joystick" aria-label="Drag to move" onPointerDown={e=>drive(e,true)} onPointerMove={e=>drive(e)} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}>
 {['up','right','down','left'].map(d=><i className={d} key={d}/>)}<span className="knob" ref={knob}/></div>
 <button className="flightToggle" aria-pressed={flying} onClick={switchFlight}><Symbol name="wings"/>{flying?'Land':'Fly'}</button>
 <div className="kit" aria-label="Building materials">
 {drawer&&<section className="materialsDrawer" aria-label="Material drawer">
 <div className="kitTabs">{[...Object.keys(materialGroups),'Cabin'].map(g=><button key={g} aria-pressed={group===g} onClick={()=>chooseGroup(g)}>{g}</button>)}</div>
 <div className="tray" aria-label="Building blocks">{tray(group).length?tray(group).map(m=><button key={m} aria-label={craftLabels[m]??m} aria-pressed={!toy&&material===m} title={craftLabels[m]??m} onClick={()=>{setToy(null);setMaterial(m);setDrawer(false);}}><Cube name={m}/></button>):<button className="craftHint" onClick={()=>{setDrawer(false);setCraftOpen(true);}}>Craft cabin pieces</button>}</div></section>}
 <div className="kitDock"><button className="blockChip" aria-expanded={drawer} aria-label="Choose building block" onClick={()=>setDrawer(v=>!v)}>{toy?<Symbol name={toy==='hammer'?'hammer':'sword'}/>:<Cube name={material}/>}<span>{toy?'Tools':craftLabels[material]??material}</span><span aria-hidden="true">{drawer?'⌄':'⌃'}</span></button>
 {unlockedCabin.includes('door')&&!toy&&<button className="useDoor" onClick={()=>{setDrawer(false);engine.current?.act('use')}}><Symbol name="door"/>Door</button>}</div></div>
 <section className={'actions '+(flying?'inFlight':'')} aria-label="Actions">
 {flying&&[1,-1].map(v=><button key={v} className="altitude" onPointerDown={e=>altitude(e,v)} onPointerUp={releaseAltitude} onPointerCancel={releaseAltitude} onLostPointerCapture={releaseAltitude}><Symbol name={v>0?'jump':'down'}/><span>{v>0?'Up':'Down'}</span></button>)}
 {(flying?['break','place']:['jump','break','place']).map(name=><button key={name} className={name} onPointerDown={name==='jump'?e=>{if(activatesOnPress(e)){e.preventDefault();engine.current?.jump();}}:undefined} onClick={e=>runAction(name,e)} disabled={name==='place'&&group==='Cabin'&&!unlockedCabin.length&&!toy&&ride!=='dragon'}><Symbol name={name==='place'?(ride==='dragon'?'spark':toy==='hammer'?'hammer':toy?'sword':name):name}/><span>{name==='place'?(ride==='dragon'?'Spark':toy?'Swing':name):name}</span></button>)}</section></>}
 {adventure&&!error&&<div className="shade"><section className="sheet adventureSheet" role="dialog" aria-modal="true" aria-label="Adventure">
 <div className="craftHeader"><h2>Adventure</h2><button className="closeBench" onClick={()=>setAdventure(false)} aria-label="Close adventure">×</button></div>
 <p>Summon a friend on open ground ahead, then mount it. Challengers only appear when you summon them. They never hurt you or break your builds.</p>
 <div className="adventureGrid">
 {[['horse','🐴 Pony'],['dragon','🐲 Sky dragon'],['mossling','🌱 Mossling'],['pebble','🪨 Pebble golem']].map(([kind,label])=><button key={kind} onClick={()=>{engine.current?.summon(kind);setAdventure(false);}}>{label}</button>)}
 <button onClick={()=>{setAdventure(false);setRide(engine.current?.mountRide()??null);}}>{ride?'Dismount':'Mount nearby'}</button>
 <button onClick={()=>{setRide(null);engine.current?.dismiss();setAdventure(false);}}>Clear summoned</button>
 <button onClick={()=>{setToy('wood sword');setSwing(0);setAdventure(false);}}>Equip sword</button>
 <button onClick={()=>{setToy('hammer');setSwing(0);setAdventure(false);}}>Equip hammer</button>
 </div><p className="tip">Ride with the stick. On a dragon, hold Up or Down and tap Spark. On foot, aim the + at a challenger and tap Swing. A hit flashes and pushes challengers back. They burst into stars and disappear at zero HP. Choose a block to put your tool away.</p>
 </section></div>}
 {craftOpen&&!error&&<div className="shade"><section className="sheet craftSheet" role="dialog" aria-modal="true" aria-label="Crafting bench">
 <div className="craftHeader"><h2>Crafting bench</h2><button className="closeBench" onClick={()=>setCraftOpen(false)} aria-label="Close crafting bench">×</button></div>
 <p>Break wood, stone, sand or diamond blocks to refill your supplies. Craft a cabin piece once and build with it as often as you like.</p>
 <div className="stock" aria-label="Crafting supplies">{stockNames.map(n=><span key={n}><Cube name={n}/>{bag.stock[n]??0} {n}</span>)}</div>
 <div className="recipeList">{recipes.map(r=>{
  const ready=bag.unlocked.includes(r.id);
  return <div className="recipe" key={r.id}><span className="recipeIcon" aria-hidden="true">{r.icon}</span><div><strong>{r.label}</strong><small>{ready?(playItems.includes(r.id)?'Pretend play only':'Unlocked for building'):Object.entries(r.cost).map(([a,n])=>n+' '+a).join(' · ')}</small></div><button aria-label={(ready?(playItems.includes(r.id)?'Equip ':'Build with '):'Craft ')+r.label} disabled={!ready&&!canCraft(bag,r)} onClick={()=>onRecipe(r)}>{ready?(playItems.includes(r.id)?'Equip':'Build'):'Craft'}</button></div>;
 })}</div>
 <div className="sheetButtons"><button className="primary" onClick={()=>setCraftOpen(false)}>Back to island</button></div>
 </section></div>}
 {(help||error)&&<div className="shade"><section className="sheet" role="dialog" aria-modal="true" aria-label={error?'Graphics unavailable':'How to play'}>
 <h2>{error?'The island couldn’t open':'Make the island yours'}</h2>
 {error?<p>Try opening the game in an up-to-date Chrome browser with graphics acceleration enabled.</p>:<><p><strong>Move:</strong> Drag the left circle. <strong>Look:</strong> Drag anywhere on the island.</p><p><strong>Build:</strong> Aim the + at a block, choose a color, and tap Place. Tap Break to remove a block.</p><p><strong>Craft:</strong> Tap Craft for recipes. Try planks, windows, and roof shingles. Place a door in a two-block opening, then aim at it and tap Use door to open it. Open the block chip at the bottom to switch materials. Use Break to destroy a block; Swing never breaks blocks.</p><p><strong>Star hunt:</strong> Walk into six golden stars. Look around the trees, the arch, and the lighthouse.</p><p><strong>Explore:</strong> Cross the bridges to the animal meadow and Crystal Cove. Tap <strong>Fly</strong> and hold <strong>Up</strong> or <strong>Down</strong>. Find water, lava, diamonds, and more under <strong>Treasure</strong>.</p><p className="tip">On a computer: WASD to move, drag to look, Space to jump, E to place, Q to break, R to use a door, and F to fly. In flight, hold Space to rise or Shift to descend.</p><p className="tip">{offline?'Ready to play offline. ':''}Builds save in this browser.</p></>}
 <div className="sheetButtons">{!error&&<button onClick={()=>{engine.current?.home();setHelp(false)}}>Return to start</button>}<button className="primary" onClick={()=>error?location.reload():setHelp(false)}>{error?'Try again':'Back to play'}</button></div></section></div>}
 </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
