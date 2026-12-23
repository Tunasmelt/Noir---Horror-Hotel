import { durations } from "../../shared/gestures.js";
import { ease } from "../../shared/props.js";

const duration = durations.collect;
const pickup = g => g?.kind === "collect" && (g.record != null || g.cell != null);
const keyOf = (p,g) => JSON.stringify([p.id,g.seq??p.actionSeq,
  g.cell != null ? "cell" : "record",g.cell??g.record]);
const awarded = (s,g) => !!g.collected &&
  (g.cell != null ? s.taken?.includes(g.cell) : s.found?.includes(g.record));

// The actual inventory and source mesh always use the match state. This
// private clock only schedules the view-model after the award packet.
export function pickupPresentation() {
  let current, retired, last;
  function retire(key) {
    retired=key??current?.key??retired;
    current=undefined;
  }
  return (s,p,item,dt,holding=false) => {
    const g=pickup(p.gesture) ? p.gesture :
      !p.gesture && pickup(item?.gesture) ? item.gesture : undefined;
    const key=g && keyOf(p,g);
    const owner=JSON.stringify([p.id,p.role,p.appearance]);
    const roundCut=!!last && s.time>last.time+1;
    const cut=!!last && (last.owner!==owner ||
      Math.hypot(p.x-last.x,p.z-last.z)>1.8 || roundCut);
    last={owner,x:p.x,z:p.z,time:s.time};
    const invalid=!!(s.end||p.out||p.caught||p.camera||p.hidden!=null||
      p.cover||p.vault||p.motion==="Sprint");
    const pickupCut=cut || invalid && !!(current||key);
    const suppress=()=>({player:pickup(p.gesture)?{...p,gesture:undefined}:p,
      inspection:undefined,cut:pickupCut,hard:cut});
    if(cut||invalid){
      retire(key);
      if(roundCut&&!key)retired=undefined;
      return suppress();
    }
    if(p.gesture && !pickup(p.gesture)){
      retire();
      return {player:p,cut:false};
    }
    if(key && key!==current?.key && key!==retired){
      current={key,g:{...g},phase:0,confirmed:false,pending:0};
    }
    if(key && key===retired) return suppress();
    if(!current) return {player:p,cut:false};
    if(!key && !current.confirmed){
      retire(); // a failed reach never becomes an item
      return {player:p,cut:false};
    }
    const raw=g ? Math.max(0,Math.min(1,1-g.remaining/duration)) : 1;
    const confirmed=!!g && awarded(s,g);
    if(current.confirmed && !awarded(s,current.g)){
      retire(); // failed/revoked inventory, not a speculative carry
      return {...suppress(),cut:true};
    }
    if(g && g.collected && !confirmed){
      retire(key);
      return {...suppress(),cut:true};
    }
    const step=Math.max(0,Math.min(.1,dt))/duration;
    let firstAward=false, inspection;
    if(!current.confirmed){
      if(confirmed){
        // First displayed award: exact beginning of handoff, even if a
        // packet skipped the contact phase. Never replay this edge.
        current.confirmed=true;
        current.g={...g};
        current.phase=.4;
        firstAward=true;
      }else {
        current.g={...g};
        current.phase=Math.max(current.phase,
          Math.min(.39,raw+.05,Math.max(raw,current.phase+step)));
      }
    }else{
      // An old pre-award packet may not rewind a confirmed object.
      // Finish a short local carry even after the server clears its gesture.
      const hold=key===current.key && item?.active && current.phase<=.710001;
      // A held input can wait briefly for the authoritative inspection phase.
      // Never expose the insert or support hand until inspection confirms it.
      const pending=holding && key===current.key && confirmed && !item &&
        current.phase<=.710001 && current.pending<.32;
      if(pending && current.phase+step>=.71)current.pending+=Math.max(0,Math.min(.1,dt));
      current.phase=Math.min(hold || pending ? .71 : 1,current.phase+step);
      if(key===current.key && item && (hold||!item.active)){
        inspection={...item,mix:(item.mix||0)*ease(.55,.71,current.phase)};
      }
      if(current.phase>=1){
        retire(key);
        return suppress();
      }
    }
    const visual={...current.g,remaining:duration*(1-current.phase),
      collected:current.confirmed};
    return {player:{...p,gesture:visual},inspection,
      key:current.key,firstAward,cut:false,phase:current.phase};
  };
}

// Retain the original camera-space contact through lift and pocket. Before
// award, use the live projected target. If the award arrives after a turn,
// reuse the last valid approach; never invent a target in front of the eye.
export function pickupProjection() {
  let key, last, locked, decided;
  function reset(){key=last=locked=decided=undefined;}
  return {
    reset,
    apply(player,pose){
      if(pose.pickupCut||!pose.pickupKey||!pickup(player.gesture)){
        reset();return;
      }
      if(key!==pose.pickupKey){reset();key=pose.pickupKey;}
      const sample=pose.contact && {point:pose.contact.clone(),
        fov:pose.fov,turn:pose.orientation?.clone()};
      if(!player.gesture.collected){
        if(sample)last=sample;
        return;
      }
      if(!decided){locked=sample||(!pose.reachBlocked?last:undefined);decided=true;}
      pose.pickupAnchor=locked;
      // A missing anchor suppresses a phantom object and reach.
      if(!locked)pose.contact=undefined;
    }
  };
}
