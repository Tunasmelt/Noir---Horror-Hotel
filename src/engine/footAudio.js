import { sameLevel } from "../../shared/levels.js";
import { footSurface, floorAt, footing } from "../../shared/floor.js";
import { dist } from "../../shared/world.js";
import { aperture } from "./acoustics.js";

const gain = { Sprint: .64, Walk: .4, Sneak: .11, Limp: .32, Crawl: .081 };
const active = p => !p.out && !p.caught && !p.camera && !p.cover && p.hidden == null;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const counter = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const direction = (a,b,u) => Number.isFinite(a) && Number.isFinite(b)
  ? a+u*Math.atan2(Math.sin(b-a),Math.cos(b-a)) : b;
// The scene already displays the predicted local pose and buffered observers.
// Sample materials at that clock's crossing, not the latest packet's endpoint.
export function stepMix(s, ear, q, yaw, event) {
  if (!active(q) || q.vault || ear.out) return;
  const d = dist(ear, q);
  if (!sameLevel(ear,q) || d > 15) return;
  const local = ear.id === q.id, landing = event?.kind === "landing";
  const mode = event?.pose.motion ?? q.motion;
  const volume = landing ? .76 : gain[mode];
  if (!volume) return;
  const open = local ? 1 : aperture(s,ear,q).open;
  const pose = event?.pose ?? q;
  const finish = landing ? floorAt(pose) : footSurface(pose);
  const side = event?.side ?? 0;
  // Use the current player centre for attenuation and the occlusion ceiling;
  // no extrapolated heel can turn a closed doorway into a clear path.
  const pan = local ? (event && !landing ? .115*(side ? 1 : -1)*
    (Number.isFinite(pose.direction) ? Math.cos(pose.direction-yaw) : 1) : 0)
    : ((q.x-ear.x)*Math.cos(yaw)-(q.z-ear.z)*Math.sin(yaw))/Math.max(d,1);
  const boost = clamp(Number.isFinite(pose.boost) ? pose.boost : Number(mode==="Sprint"),0,1);
  const load = mode === "Sprint" ? .83+.17*boost : mode === "Limp" && event ? (side ? .82 : 1.12) : 1;
  const seq = event?.sequence ?? 0;
  // Repeatable, bounded variation; the sample itself has independent noise.
  const variant = event ? seq % (landing ? 2 : 3) : 0;
  const rate = landing ? .94+variant*.05 : clamp(.98+(side?.025:-.025)+(variant-1)*.025+(mode==="Sprint"?.025:0),.89,1.11);
  return {
    pan:clamp(pan,-1,1), volume:volume*load*footing[finish].gain*(local?.72:(.28+.72*open)/(1+.093*d*d)),
    cutoff:(550+5650*open**2)*(landing?.72:1), finish,
    ...(event ? {kind:landing?"landing":"step",side,variant,rate,sequence:seq,mode,
      x:pose.x,z:pose.z} : {}),
  };
}
function pose(p) {
  return { id:p.id,role:p.role,appearance:p.appearance,x:p.x,z:p.z,
    stride:counter(p.stride),landings:counter(p.landings),motion:p.motion,
    direction:p.direction,boost:p.boost,active:active(p),vault:!!p.vault };
}
const discontinuity = (a,b) => a.role!==b.role || a.appearance!==b.appearance ||
  !sameLevel(a,b) || Math.hypot(a.x-b.x,a.z-b.z)>1.8;
// A high-water mark consumes crossings even while muted, hidden or inaudible.
// A short prediction rewind can then revisit the same integer without a repeat.
export function footfalls() {
  const states = new Map();
  let listener;
  const reset = () => {states.clear();listener=undefined;};
  function update(s,ear,yaw,play) {
    if (listener!==ear.id) { reset(); listener=ear.id; }
    const present = new Set();
    for(const p of s.players) {
      present.add(p.id);
      const b=pose(p), step=Math.floor(b.stride), previous=states.get(p.id);
      if(!previous || discontinuity(previous.pose,b)) {
        states.set(p.id,{pose:b,step,landing:b.landings});
        continue;
      }
      const a=previous.pose, lastStep=previous.step, lastLanding=previous.landing;
      previous.pose=b;
      previous.step=Math.max(lastStep,step);
      previous.landing=Math.max(lastLanding,b.landings);
      if(!a.active || !b.active || s.end) continue;
      if(b.landings>lastLanding) {
        // Only the fresh impact window can produce a slam; never replay a
        // missed landing after rejoining or a delayed/background frame.
        if(!b.vault && p.impact>0) {
          const e={kind:"landing",sequence:b.landings,side:0,pose:b};
          const mix=stepMix(s,ear,p,yaw,e);
          if(mix) play(mix,0);
        }
        continue;
      }
      if(a.vault || b.vault || step<=lastStep || b.stride<=a.stride) continue;
      // Collapse missed crossings rather than play a burst after a stalled
      // frame. The most recent crossing is audible only if still nearby in
      // stride phase; at ordinary 25 Hz/network interpolation exactly one fires.
      if (b.stride-a.stride>1.5 || b.stride-step>.42) continue;
      const u=clamp((step-a.stride)/(b.stride-a.stride),0,1);
      const motion=gain[b.motion]?b.motion:a.motion;
      if(!gain[motion]) continue;
      const contact={...b,motion,stride:step,x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,
        direction:direction(a.direction,b.direction,u),
        boost:Number.isFinite(a.boost)&&Number.isFinite(b.boost)?a.boost+(b.boost-a.boost)*u:b.boost};
      const e={kind:"step",sequence:step,side:step%2,pose:contact};
      const mix=stepMix(s,ear,p,yaw,e);
      if(mix) play(mix,e.side);
    }
    for(const id of states.keys()) if(!present.has(id)) states.delete(id);
  }
  update.reset=reset;
  return update;
}
