// Perspective CPU renderer for browsers that cannot initialize WebGL 2.
export function canvasRenderer(chunks, palette){
 const domElement=document.createElement('canvas'), c=domElement.getContext('2d',{alpha:false});
 if(!c)throw Error('Canvas unavailable');
 let w=1,h=1,previous='',last=0;
 const rgb=(b,k)=>'rgb('+[b>>16,b>>8&255,b&255].map(x=>Math.min(255,Math.round(x*k))).join(',')+')';
 return {domElement,dispose(){},setSize(width,height){const s=Math.min(1,900/Math.max(1,width));w=domElement.width=Math.max(1,Math.round(width*s));h=domElement.height=Math.max(1,Math.round(height*s));previous=''},
 render(cam,hit,t,revision,stars=[],pets=[]){
  const p=cam.position, yaw=cam.rotation.y,pitch=cam.rotation.x, k=[p.x,p.y,p.z,yaw,pitch,revision,hit?.cell.join(','),pets[0]?.x.toFixed(3)].join('/');
  if(k===previous||t-last<28)return;previous=k;last=t;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch), f=h/2/Math.tan(cam.fov*Math.PI/360);
  const horizon=h/2+f*Math.tan(pitch);
  let s=c.createLinearGradient(0,0,0,Math.max(1,horizon));s.addColorStop(0,'#a9b4f1');s.addColorStop(1,'#d3dafe');c.fillStyle=s;c.fillRect(0,0,w,h);
  const camera=(x,y,z)=>{let dx=x-p.x,dy=y-p.y,dz=z-p.z,a=dx*cy-dz*sy,b=dx*sy+dz*cy;return [a,dy*cp+b*sp,dy*sp-b*cp]};
  const point=(v)=>[w/2+v[0]*f/v[2],h/2-v[1]*f/v[2]];
  const sun=camera(24,20,-40);
  if(sun[2]>1){const [sx,yy]=point(sun);const r=Math.min(h/12,1.9*f/sun[2]);c.fillStyle='#fff0bb';c.save();c.translate(sx,yy);c.rotate(-.16);c.fillRect(-r,-r,2*r,2*r);c.restore();}
  c.fillStyle='#eef0ff';for(const [x,y,z,k] of [[-28,15,-32,7],[8,17,-40,9],[29,13,-23,7],[-21,15,23,8],[3,17,37,10]]){
   const a=camera(x,y,z);if(a[2]<4)continue;const [ex,ey]=point(a),u=k*f/a[2];c.fillRect(ex-u*.5,ey,u,u*.16);c.fillRect(ex-u*.24,ey-u*.11,u*.48,u*.14)
  }
  const hy=Math.max(0,Math.min(h,horizon));const sea=c.createLinearGradient(0,hy,0,Math.max(hy+1,h));sea.addColorStop(0,'#73b9e6');sea.addColorStop(1,'#37a0dc');c.fillStyle=sea;c.fillRect(0,hy,w,h-hy);
  c.fillStyle='#a7def233';for(let i=0;i<34;i++){const q=(i*.618)%1;const y=hy+(h-hy)*q*q;const x=(((i*.734+cy*.19)%1+1)%1)*w;c.fillRect(x,y,8+q*45,1+q*1.5);}
  let visible=[];
  for(const [ck,faces] of chunks){
   const [cx,cz]=ck.split(':').map(Number), center=camera(cx*8+4,p.y,cz*8+4);
   if(center[2]<-6||center[2]>84||Math.abs(center[0])>(center[2]+6)*w/(2*f)+8)continue;
   for(const quad of faces){
   const [x,y,z,n,verts,shade,b,side]=quad;
   const [vx,vy,vz]=verts[0];
   if(n[0]*(p.x-x-vx)+n[1]*(p.y-y-vy)+n[2]*(p.z-z-vz)<=0)continue;
   const mid=camera(x+.5,y+.5,z+.5);if(mid[2]<-.8||mid[2]>78||Math.abs(mid[0])>(mid[2]+1)*w/(2*f)+1.2||Math.abs(mid[1])>(mid[2]+1)*h/(2*f)+1.2)continue;
   let src=verts.map(([a,d,e])=>camera(x+a,y+d,z+e)), poly=[];
   for(let j=0;j<4;j++){
    const a=src[j],b=src[(j+1)%4];if(a[2]>=.095)poly.push(a);
    if((a[2]>=.095)!==(b[2]>=.095)){const m=(.095-a[2])/(b[2]-a[2]);poly.push([a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m,.095]);}
   }
   if(poly.length<3)continue;
   const sel=hit?.cell[0]===x&&hit.cell[1]===y&&hit.cell[2]===z;
   visible.push([mid[2],poly.map(point),rgb(b==='grass'&&side?0xa47c4c:palette[b],shade),sel]);
  }
  }
  for(const pet of pets){
   const a=camera(pet.x,pet.y,pet.z);if(a[2]<.36||a[2]>40||Math.abs(a[0])>(a[2]+2)*w/(2*f))continue;
   const [x,y]=point(a),u=f/a[2],side=pet.dir;
   for(const [dx,dy,dz,bw,bh,bd,color] of pet.parts){
    const px=x+dx*u*side,py=y-dy*u,wx=Math.max(1,bw*u*.5),wy=Math.max(1,bh*u*.5);
    visible.push([a[2]+(Math.abs(dz)>0?-.013:0),[[px-wx,py-wy],[px+wx,py-wy],[px+wx,py+wy],[px-wx,py+wy]],rgb(color,1),false]);
   }
  }
  for(const star of stars){
   const a=camera(star.x,star.y,star.z);
   if(a[2]<.35||a[2]>50)continue;
   const [x,y]=point(a),r=Math.min(h*.35,.38*f/a[2]);
   visible.push([a[2],[[x,y-r*1.2],[x+r*.82,y],[x,y+r*1.2],[x-r*.82,y]],'#ffdb4a',true]);
  }
  visible.sort((a,b)=>b[0]-a[0]);
  for(const [,poly,col,sel] of visible){
   c.beginPath();c.moveTo(...poly[0]);for(let j=1;j<poly.length;j++)c.lineTo(...poly[j]);c.closePath();
   c.fillStyle=col;c.fill();c.strokeStyle=sel?'#fff4bf':'#31513724';c.lineWidth=sel?2:0.65;c.stroke();
  }
 }
 };
}
