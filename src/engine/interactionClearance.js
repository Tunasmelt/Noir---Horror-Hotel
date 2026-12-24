import * as T from "three";
import { walls } from "../../shared/world.js";
import { doors, doorFraction, doorPose } from "../../shared/props.js";
import { guests } from "../../shared/guests.js";
import { opening } from "../../shared/foyer.js";

const box = (x,z,w,d,top,bottom=0,angle=0,id="wall") => ({
  x,z,hx:w/2,hz:d/2,bottom,top,c:Math.cos(angle),s:Math.sin(angle),id,
});
// The collision map is horizontal. These heights follow the visible furniture
// in lobby.js, rooms.js, guests.js, service.js and hotel.js instead. Do not
// turn a knee-high worktop into a ceiling-high obstacle to a reaching hand.
export const interactionSurfaces = Object.freeze([
  ...walls.filter(([x,z])=>x!==0||z!==-6.5).map(([x,z,w,d])=>box(x,z,w,d,3.5)),
  box(0,-6.5,3.79,1.044,1.177,0,0,"reception"),
  box(9.75,5.6,3.12,1.474,1.133,0,0,"island"),
  box(10.9,1.12,3.21,1.386,.985,0,0,"pantry"),
  box(13.06,5,1.31,8.71,1.06,0,0,"kitchen-side"),
  box(10.85,-8.35,4.95,1.47,1.06,0,0,"security"),
  box(3.61,.12,.448,.85,1.04,.90,0,"gallery-shelf"),
  box(-40,-4.63,3.32,1.44,2.08,0,0,"breaker-bank"),
  box(40,-5,2.8,1.12,1.26,0,0,"radio-table"),
  ...guests.map(({x,z},i)=>box(x,z,2,.83,.96,0,0,"dresser-"+i)),
  ...[-5,5].map(z=>box(-5.47,z-4.16,2.19,1.26,2.69,0,0,"wardrobe")),
]);

// Segment vs oriented, radius-expanded box. The L-infinity expansion is a
// deliberately conservative proxy, not a skin/mesh intersection test.
export function segmentEntry(a,b,o,r=0) {
  const ax=a.x-o.x, az=a.z-o.z, bx=b.x-o.x, bz=b.z-o.z;
  const start=[ax*o.c-az*o.s,a.y,ax*o.s+az*o.c];
  const end=[bx*o.c-bz*o.s,b.y,bx*o.s+bz*o.c];
  const min=[-o.hx-r,o.bottom-r,-o.hz-r], max=[o.hx+r,o.top+r,o.hz+r];
  let lo=0,hi=1;
  for(let i=0;i<3;i++){
    const d=end[i]-start[i];
    if(Math.abs(d)<1e-9){if(start[i]<min[i]||start[i]>max[i])return 1;continue;}
    const p=(min[i]-start[i])/d,q=(max[i]-start[i])/d;
    lo=Math.max(lo,Math.min(p,q)); hi=Math.min(hi,Math.max(p,q));
    if(lo>hi)return 1;
  }
  return lo;
}

// The camera's world FOV differs from the 58-degree hand camera. The same
// image ray has wider X and Y in world space at the same nominal depth.
export function interactionClearance(s,camera,staticSurfaces=interactionSurfaces) {
  const eye=camera.position;
  const ratio=Math.tan(camera.fov*Math.PI/360)/Math.tan(29*Math.PI/180);
  const near=staticSurfaces.filter(o=>Math.hypot(Math.max(0,Math.abs(eye.x-o.x)-o.hx),
    Math.max(0,Math.abs(eye.z-o.z)-o.hz))<2.8);
  for(let i=0;i<doors.length;i++){
    if(Math.hypot(eye.x-doors[i][0],eye.z-doors[i][1])>4.5)continue;
    const d=doorPose(i,doorFraction(s,i),s.hinges?.[i]);
    near.push(box(d.x,d.z,.30,2,2.52,0,d.angle,"door-"+i));
  }
  const drop=Math.max(0,Math.min(1,s.shutter?.drop||0));
  if(drop>0&&Math.hypot(eye.x-opening.x,eye.z-opening.z)<4){
    const dy=opening.height/14;
    // Match the actual slat travel including the partly raised last slat.
    const bottom=opening.height*(1-drop);
    near.push(box(opening.x,opening.z,.156,opening.width-.08,
      bottom+Math.ceil(drop*14)*dy,bottom,0,"shutter"));
  }
  const world=new T.Vector3();
  function entry(a,b,r=0){
    let t=1;
    for(const o of near){t=Math.min(t,segmentEntry(a,b,o,r));if(t===0)break;}
    return t;
  }
  function viewClear(point,radius=0,scale=1){
    world.set(point.x*ratio*scale,point.y*ratio*scale,point.z*scale);
    camera.localToWorld(world);
    return entry(eye,world,radius*scale*Math.max(1,ratio))>=1-1e-8;
  }
  return {
    entry,viewClear,
    target(point){
      const distance=Math.hypot(point.x-eye.x,point.y-eye.y,point.z-eye.z);
      // Allow a contact on the last 40 mm of its own surface, never an
      // entire excluded door or counter. A target behind it still fails.
      return (1-entry(eye,point))*distance<=.04001;
    },
    // Scale the assembly along its own image ray, maintaining projected
    // size and centre. Solve the radius and distance together (both shrink).
    carry(center,size,item){
      const radius=(item==="record"?.36:.18)*size+.012;
      if(viewClear(center,radius))return 1;
      let lo=0,hi=1;
      for(let i=0;i<10;i++){
        const t=(lo+hi)/2;
        if(viewClear(center,radius,t))lo=t;else hi=t;
      }
      return lo;
    },
    // SpotLight's mount is already in WORLD-camera units, not hand units.
    lampOrigin(mount){
      world.set(mount.x,mount.y,mount.z);camera.localToWorld(world);
      const t=Math.max(0,entry(eye,world,.012)-.015);
      const f=t>=.985?1:t;
      return {x:mount.x*f,y:mount.y*f,z:mount.z*f};
    },
  };
}

// Retract a free wrist or the torch with all its samples together. The
// closest clear pose wins; if no tested pose fits, stow below the viewport.
// Never apply this to a deliberately planted or paired contact.
export function foldArm(arm,clearance,proxies,previous=0,dt=0,reduced=false) {
  if(!clearance)return 0;
  const start=arm.position.clone(), goal=new T.Vector3(start.x*.46,Math.min(start.y,-.49),-.09);
  const at=new T.Vector3();
  function safe(){
    return proxies.every(([offset,r])=>clearance.viewClear(at.copy(offset)
      .applyQuaternion(arm.quaternion).add(arm.position),r));
  }
  const recovery=reduced?0:previous*Math.exp(-Math.max(0,Math.min(.1,dt))*16);
  const base=recovery<.015?0:recovery;
  for(let i=0;i<=12;i++){
    const amount=base+(1-base)*i/12;
    arm.position.lerpVectors(start,goal,amount);
    if(safe())return amount;
  }
  arm.position.set(goal.x,Math.min(start.y,-.85),-.18);
  return 1;
}

// Only the decorative approach/return arc can shrink; never move the
// calibrated contact or paired/collect pose to satisfy a collision proxy.
export function clearReachArc(arm, path, clearance, proxies) {
  const start=arm.position.clone(), rotation=arm.quaternion.clone();
  const offset=new T.Vector3(path.x,path.y,path.z), at=new T.Vector3();
  function apply(amount) {
    arm.position.copy(start).addScaledVector(offset,amount);
    arm.quaternion.copy(rotation);
    arm.rotateZ(path.roll*amount);
  }
  if(!clearance){apply(1);return 1;}
  const safe=()=>proxies.every(([point,r])=>clearance.viewClear(
    at.copy(point).applyQuaternion(arm.quaternion).add(arm.position),r));
  // If the base pose intentionally touches a prop, keep it unchanged.
  if(!safe())return 0;
  for(const amount of [1,.75,.5,.25,0]){
    apply(amount);
    if(safe())return amount;
  }
  apply(0);
  return 0;
}
