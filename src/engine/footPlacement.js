import * as T from "three";
import { runners } from "../../shared/north.js";
import { blocked } from "../../shared/world.js";
import { solve } from "./ik.js";

const inside = (x,z,cx,cz,w,d) => Math.abs(x-cx)<w/2 && Math.abs(z-cz)<d/2;
// The hotel uses separate world regions at Y=0. Match the major raised
// rendered floor surfaces (not acoustic floorAt, which is deliberately coarser).
export function floorElevation(x,z) {
  let y=0;
  if(inside(x,z,0,1.98,2.68,15.85)) y=.0165;
  if(inside(x,z,-9.77,6.42,5.55,4.31) ||
     inside(x,z,-9.77,-3.58,5.55,4.31)) y=Math.max(y,.013);
  if(inside(x,z,9,5,9.61,9.63)) y=Math.max(y,.012);
  if(inside(x,z,11,-18,5.75,7.76)) y=Math.max(y,.01);
  if(runners.some(([cx,cz,w,d])=>inside(x,z,cx,cz,w,d))) y=Math.max(y,.0165);
  // The raised roof walkway has repeated 17 mm crossbars on a 10 mm base.
  // Use their top envelope for contact rather than jerking the shoe per bar.
  if(inside(x,z,40,0,2.1,7.6)) y=Math.max(y,.0235);
  return y;
}

// Sample the real private rig's skin, not just an ankle joint at an assumed
// height. Select one low vertex per toe/heel/side cell in mesh bind space.
export function soleSamples(scene) {
  const shoe=scene.getObjectByName("Footwear");
  const pos=shoe.geometry.attributes.position, ids=[...new Set(shoe.geometry.index.array)];
  const v=new T.Vector3();
  return ["L","R"].map(side=>{
    const cells=new Map(), candidates=[];
    for(const i of ids) {
      if((pos.getX(i)<0)!==(side==="L")) continue;
      candidates.push(i);
      if(pos.getY(i)>.115) continue;
      const key=Math.floor(pos.getX(i)/.022)+":"+Math.floor(pos.getZ(i)/.022);
      const old=cells.get(key);
      if(old==null || pos.getY(i)<pos.getY(old)) cells.set(key,i);
    }
    const extremes=new Set(cells.values());
    // A rolling toe or heel can make a higher bind-space side point become
    // the lowest world-space point. Include directional support vertices.
    for(const angle of [0,.45,.85,1.25,1.55])
      for(let k=0;k<12;k++) {
        const a=k*Math.PI/6, nx=Math.sin(angle)*Math.cos(a),
          ny=-Math.cos(angle), nz=Math.sin(angle)*Math.sin(a);
        let best=-Infinity, index;
        for(const i of candidates) {
          const dot=nx*pos.getX(i)+ny*pos.getY(i)+nz*pos.getZ(i);
          if(dot>best) {best=dot;index=i;}
        }
        extremes.add(index);
      }
    const indices=[...extremes];
    const point=(i,out)=>shoe.getVertexPosition(i,out).applyMatrix4(shoe.matrixWorld);
    const best=new T.Vector3();
    const measured={gap:0,index:indices[0],point:best};
    return {side,indices,point,gap(){
      measured.gap=Infinity;
      for(const i of indices) {
        point(i,v);
        const gap=v.y-floorElevation(v.x,v.z);
        if(gap<measured.gap) {
          measured.gap=gap; measured.index=i; best.copy(v);
        }
      }
      return measured;
    }};
  });
}

function clearSegment(state, at, delta) {
  if (!state) return true;
  for (let i=0;i<=5;i++)
    if (blocked(state,at.x+delta.x*i/5,at.z+delta.z*i/5,.035)) return false;
  return true;
}
const active = p => !p.vault && !p.gesture && !p.camera && !p.cover &&
  p.hidden == null && !p.caught && !p.out && !(p.injured && p.low);

// First-person only. The shared capsule and third-person contact solver are
// untouched. Hold a sole landmark during contact, release through swing,
// and softly give up the horizontal lock at the edge of the IK envelope.
export function footPlacement(scene) {
  const soles=soleSamples(scene);
  const feet=soles.map(s=>({
    ...s, thigh:scene.getObjectByName("Thigh"+s.side),
    knee:scene.getObjectByName("Shin"+s.side),
    ankle:scene.getObjectByName("Foot"+s.side),
    anchor:undefined, weight:0, lift:0,
  }));
  let last;
  const origin=new T.Vector3(), hip=new T.Vector3(), pole=new T.Vector3();
  const goal=new T.Vector3(), delta=new T.Vector3(), at=new T.Vector3();
  const orientation=new T.Quaternion();
  const reset=()=>{for(const f of feet){f.anchor=undefined;f.weight=0;}};
  function step(p,reduced=false,state) {
    const cut=!last || p.id!==last.id || p.role!==last.role || p.appearance!==last.appearance ||
      Math.hypot(p.x-last.x,p.z-last.z)>1.8;
    last={id:p.id,role:p.role,appearance:p.appearance,x:p.x,z:p.z};
    if(cut || reduced || !active(p)) reset();
    scene.updateMatrixWorld(true);
    if(!active(p)) {
      for(const f of feet) f.lift=Math.max(0,f.gap().gap);
      return feet;
    }
    scene.getWorldQuaternion(orientation);
    for(const f of feet) {
      const base=f.gap();
      const gap=base.gap;
      // The contact sample is allowed to rise during toe-off. Don't flatten
      // flying sprint frames or impose a plant during an authored gesture.
      if(gap>.078 || reduced) f.anchor=undefined;
      if(!reduced && !f.anchor && gap<.027 &&
          (!state || !blocked(state,base.point.x,base.point.z,.035))) {
        f.anchor=base.point.clone();
        f.anchorIndex=base.index;
      }
      f.weight=f.anchor ? 1-T.MathUtils.smoothstep(gap,.026,.078) : 0;
      f.ankle.getWorldPosition(origin);
      goal.copy(origin);
      if(f.anchor) {
        f.point(f.anchorIndex,at);
        // Rolling across the shoe can lift the original point naturally.
        if(at.y-floorElevation(at.x,at.z)>.105) {
          f.anchor=undefined;f.weight=0;
        } else {
          delta.subVectors(f.anchor,at);delta.y=0;
          delta.clampLength(0,.18);
          // Sliding the target only at the reach limit avoids a hard release.
          f.anchor.x=at.x+delta.x;f.anchor.z=at.z+delta.z;
          delta.multiplyScalar(f.weight);
          if(!clearSegment(state,at,delta)) {
            f.anchor=undefined;f.weight=0;
          } else goal.add(delta);
        }
      }
      // Penetration always gets a correction, while small airborne gaps are
      // fed back only around contact. Keep some allowance for sole roll.
      const settle=1-T.MathUtils.smoothstep(gap,.018,.070);
      goal.y += T.MathUtils.clamp((.003-gap)*settle,-.050,.13);
      if(goal.distanceToSquared(origin)>1e-9) {
        f.thigh.getWorldPosition(hip);
        f.knee.getWorldPosition(pole).sub(hip);
        // Keep the bend direction of the source animation, rather than
        // making the knee face the camera or flipping it on side steps.
        if(pole.lengthSq()<1e-8) pole.set(f.side==="L"?-.12:.12,0,1).applyQuaternion(orientation);
        solve(f.thigh,f.knee,f.ankle,goal,pole,1,true);
        scene.updateMatrixWorld(true);
        // One small vertical-only pass handles a changed toe sample at a
        // raised floor edge and the residual from the finite leg reach.
        const remaining=f.gap().gap;
        if(remaining<-.004) {
          f.ankle.getWorldPosition(goal);goal.y+=Math.min(.075,.003-remaining);
          solve(f.thigh,f.knee,f.ankle,goal,pole,1,true);
          scene.updateMatrixWorld(true);
        }
      }
      f.lift=Math.max(0,f.gap().gap);
    }
    return feet;
  }
  step.reset=()=>{reset();last=undefined;};
  return step;
}
