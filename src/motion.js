import {collides,buildTop} from './world.js';

export function resetMotion(m) { m.speedY=0; m.jumpFor=0; m.groundFor=0; }
export function queueJump(m) { m.jumpFor=.16; }
export function activatesOnPress(e) { return e.button === 0; }

export function stepPlayer(player, motion, world, dt, x, z, yaw, flight=null,speed=1) {
 if(dt<=0) return;
 const move=(axis,delta)=>{
  if(!delta)return true;
  player[axis]+=delta;
  if(!collides(world,player))return true;
  if(axis!=="y"&&!flight&&speed>1&&motion.groundFor>0){const y=player.y;player.y=Math.floor(y+.08)+1;if(!collides(world,player))return true;player.y=y;}
  player[axis]-=delta;
  return false;
 };

 if(flight){
  resetMotion(motion);
  const s=dt*8.8*speed/Math.max(1,Math.hypot(x,z));
  move('x',(x*Math.cos(yaw)-z*Math.sin(yaw))*s);
  move('z',(-z*Math.cos(yaw)-x*Math.sin(yaw))*s);
  move('y',Math.max(1.3,Math.min(buildTop+9,player.y+flight.vertical*7.5*dt))-player.y);
  return;
 }
 const supported=motion.speedY<=0&&collides(world,{x:player.x,y:player.y-.078,z:player.z});
 motion.groundFor=supported?.10:Math.max(0,motion.groundFor-dt);
 if(motion.jumpFor>0&&motion.groundFor>0){
  motion.speedY=7.25;
  motion.jumpFor=motion.groundFor=0;
 }else motion.jumpFor=Math.max(0,motion.jumpFor-dt);

 motion.speedY=Math.max(-12,motion.speedY-17*dt);
 // Raise the character before applying horizontal input so a running
 // jump can clear a ledge without ending joystick movement.
 if(!move('y',motion.speedY*dt)){
  if(motion.speedY<0){
   motion.groundFor=.10;
   const floor=predictFloor(player,world);
   if(floor!==null)player.y=floor;
  }
  motion.speedY=0;
 }
 const s=dt*4.9*speed/Math.max(1,Math.hypot(x,z));
 move('x',(x*Math.cos(yaw)-z*Math.sin(yaw))*s);
 move('z',(-z*Math.cos(yaw)-x*Math.sin(yaw))*s);
}
function predictFloor(p,world){
 const y=Math.floor(p.y+1e-5);
 if(p.y-y>.39||!collides(world,{...p,y:y-.015})||collides(world,{...p,y}))return null;
 return y;
}
