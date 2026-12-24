import {detects,listen,escapeLane} from "./awareness.js";
import { start, active, action, resolve } from "./match.js";
import { move } from "./movement.js";
import { items, doors, dist, visible, hiding } from "./world.js";
import { level, sameLevel } from "./levels.js";
import { panelHit } from "./props.js";
import { botRoute } from "./botNav.js";
import { cells } from "./placements.js";

export const difficulties={
  easy:{sight:8,think:.55,run:0,memory:2.0,pause:2.5},
  normal:{sight:12,think:.32,run:1,memory:3.0,pause:1.3},
  hard:{sight:16,think:.14,run:1,memory:4.5,pause:.5},
};
const aim=(p,q)=>Math.atan2(p.x-q.x,p.z-q.z);
const point=(x,z)=>({x,z});
const records=[1,0,2,3].map(i=>({i,...items[i],z:items[i].z+.5}));
const eastLift=point(2.77,-8.25),westLift=point(-2.77,-8.25),roofReturn=point(40,4.25),
  basementReturn=point(-40,4.25),radio=point(40,-3.21);
const patrol=[point(2.7,-8),point(2.56,-3.5),point(0,5),point(-2.8,6.2),
  point(-7.5,5),point(-8, -6.5),point(-8,-12.7),point(6.5,-12.7),
  point(6.5,-6.5),point(2.7,-4.2),point(0,8.8),point(0,11)];
const input=(p,extra={})=>({x:0,z:0,yaw:p.yaw,pitch:0,light:p.battery>3,...extra});
const request=(p,label,yaw=p.yaw)=>input(p,{yaw,use:true,expected:label});
function offer(s,p,label,yaw){
  if(action(s,{...p,yaw})?.[0]===label)return request(p,label,yaw);
}
function goal(x,z,label,yaw,tag=label){return {x,z,label,yaw,tag};}
function liftGoal(p,destination){
  if(level(p)==="roof") return goal(roofReturn.x,roofReturn.z,"Lift to Reception",Math.PI,"roof-return");
  if(level(p)==="basement")return goal(basementReturn.x,basementReturn.z,"Lift to Reception",Math.PI,"basement-return");
  if(destination==="roof")return goal(eastLift.x,eastLift.z,"Lift to Roof",-.27,"roof-lift");
  if(destination==="basement")return goal(westLift.x,westLift.z,"Lift to Basement",-.27,"basement-lift");
}
function targetAction(s,p,q,label){
  const yaw=aim(p,q);
  return (sameLevel(p,q)&&dist(p,q)<1.49)?offer(s,p,label,yaw):undefined;
}
function investigator(s,p,mind,dt){
  const teammates=s.players.filter(q=>!q.hunter&&!q.out&&q.id!==p.id);
  const hunter=s.players[0], danger=active(hunter)&&sameLevel(p,hunter)&&dist(p,hunter)<4&&visible(s,p,hunter);
  mind.evade=Math.max(0,(mind.evade||0)-dt);
  if(danger&&["Walk","Sprint"].includes(hunter.motion)&&!mind.evade&&
     !(s.sent&&p.z>16)){
    mind.lane=escapeLane(s,p,hunter);
    mind.evade=.85;
  }
  if(mind.evade&&mind.lane&&sameLevel(p,mind.lane)&&dist(p,mind.lane)>.3)
    return {target:mind.lane,run:true};
  const rescued=teammates.filter(q=>q.caught&&sameLevel(q,p)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  const nearestRescuer=rescued&&s.players.filter(q=>q.bot&&!q.hunter&&active(q)&&sameLevel(q,rescued))
    .sort((a,b)=>dist(a,rescued)-dist(b,rescued))[0];
  if(rescued&&nearestRescuer?.id===p.id&&!danger){
    const use=targetAction(s,p,rescued,"Rescue");if(use)return {use};
    return {target:goal(rescued.x,rescued.z,"Rescue",aim(p,rescued),"rescue-"+rescued.id),run:true};
  }
  const stranded=teammates.find(q=>q.caught&&!sameLevel(q,p)&&!s.players.some(b=>b.bot&&!b.hunter&&active(b)&&sameLevel(b,q)));
  if(stranded&&!danger&&s.players.filter(q=>q.bot&&!q.hunter&&active(q)).sort((a,b)=>a.id-b.id)[0]?.id===p.id)
    return {target:liftGoal(p,level(stranded))};
  if(p.battery<13&&!danger){
    const cell=cells.filter(c=>!s.taken.includes(c.id)&&sameLevel(p,c)&&dist(p,c)<4).sort((a,b)=>dist(p,a)-dist(p,b))[0];
    if(cell){
      const x=cell.x+.78*Math.sin(cell.yaw),z=cell.z+.78*Math.cos(cell.yaw);
      return {target:goal(x,z,"Take battery",aim({x,z},cell),"cell-"+cell.id)};
    }
  }
  if(s.sent){
    if(level(p)!=="main")return {target:liftGoal(p,"main")};
    let sign=p.id%2? -1:1;
    if(level(hunter)==="main"&&hunter.z>14&&p.z>10&&p.z<16&&visible(s,p,hunter))
      mind.exit= hunter.x>0?-1:1;
    sign=mind.exit??sign;
    return {target:goal(4*sign,18.64,"Escape",Math.PI,"escape"),run:danger};
  }
  if(s.found.length>=3){
    if(level(p)==="roof")return {target:goal(radio.x,radio.z,"Transmit",0,"radio")};
    return {target:liftGoal(p,"roof"),run:danger};
  }
  if(level(p)!=="main")return {target:liftGoal(p,"main")};
  const available=records.filter(r=>!s.found.includes(r.i));
  const bots=s.players.filter(q=>q.bot&&!q.hunter&&active(q));
  const index=bots.findIndex(q=>q.id===p.id);
  const r=available[Math.max(0,index)%available.length];
  if(r)return {target:goal(r.x,r.z,"Collect record",0,"record-"+r.i),run:danger};
}
function hunter(s,p,mind,ai,dt){
  const team=s.players.filter(q=>!q.hunter&&active(q));
  const sound=listen(s,p,mind,dt);
  const seen=team.filter(q=>sameLevel(p,q)&&q.hidden==null&&!q.cover&&
    (detects(s,p,q,ai.sight)||(q.motion==="Sprint"&&dist(p,q)<7)))
    .sort((a,b)=>dist(p,a)-dist(p,b))[0];
  if(seen){
    if(mind.seen!==seen.id)mind.reaction=ai.think;
    mind.seen=seen.id;mind.known={x:seen.x,z:seen.z};mind.memory=ai.memory;
  }else mind.memory=Math.max(0,(mind.memory||0)-dt);
  mind.reaction=Math.max(0,(mind.reaction||0)-dt);
  if(seen&&mind.reaction<=0){
    const use=targetAction(s,p,seen,"Capture");if(use)return {use};
  }
  if(mind.memory>0&&mind.known&&sameLevel(p,mind.known)){
    if(!seen){
      const spot=hiding.find(q=>dist(q,mind.known)<1.8&&dist(q,p)<1.5);
      if(spot){
        const label=action(s,{...p,yaw:aim(p,spot)})?.[0];
        if(label?.startsWith("Search "))return {use:request(p,label,aim(p,spot))};
      }
    }
    return {target:{...mind.known,tag:"chase"},run:!!ai.run&&p.energy>32};
  }
  mind.seen=null;
  if(sound&&!s.sent)return {target:sound,run:false};
  if(level(p)==="roof"&&!s.sent){
    mind.visitedRoof=true;
    mind.roofPatrol=(mind.roofPatrol||0)+dt;
    if(mind.roofPatrol<7)return {target:{...radio,tag:"roof-guard"},run:false};
  }
  if(level(p)!=="main")return {target:liftGoal(p,"main")};
  if(s.sent){
    const gate=point(p.id%2?-4:4,17.4);
    let g=mind.patrol%2?point(-gate.x,17.4):gate;
    if(dist(p,g)<.45){mind.patrol=(mind.patrol||0)+1;g=mind.patrol%2?point(-gate.x,17.4):gate;}
    return {target:{...g,tag:"gate-"+mind.patrol}};
  }
  // Patrol actual corridors; periodically check the roof during the radio phase.
  if(s.found.length>=3&&!mind.visitedRoof){
    mind.roofAttempt=(mind.roofAttempt||0)+dt;
    if((mind.roofAttempt||0)<15)return {target:liftGoal(p,"roof")};
    mind.visitedRoof=true;
  }
  let target=patrol[(mind.patrol||0)%patrol.length];
  if(dist(p,target)<.45){mind.patrol=(mind.patrol||0)+1;target=patrol[mind.patrol%patrol.length];}
  return {target:{...target,tag:"patrol-"+(mind.patrol||0)},run:false};
}
function steerBot(s,p,mind,plan,ai,dt){
  if(plan?.use)return plan.use;
  const target=plan?.target;
  if(!target)return input(p);
  // Contacts keep both feet and gaze in place until the shared gesture ends.
  if(p.gesture)return input(p);
  if(target.label){
    const yaw=target.label==="Capture"||target.label==="Rescue"?aim(p,target):target.yaw;
    if(dist(p,target)<.7){
      const use=offer(s,p,target.label,yaw);if(use)return use;
    }
  }
  const moved=mind.last?dist(p,mind.last):1;
  mind.last={x:p.x,z:p.z};
  mind.stuck=moved<.015?(mind.stuck||0)+dt:0;
  mind.replan=(mind.replan||0)-dt;
  const barrier=(s.shutter?.drop||0)>.16;
  const changed=barrier!==mind.barrier||mind.tag!==target.tag||!mind.goal||dist(mind.goal,target)>.7||mind.floor!==level(p);
  if(changed||!mind.path?.length||mind.replan<=0||mind.stuck>.65){
    mind.barrier=barrier;
    mind.goal={x:target.x,z:target.z};
    mind.tag=target.tag;mind.floor=level(p);
    mind.path=botRoute(s,p,target);
    mind.replan=changed ? .8 : 1.2;
    if(mind.stuck>.65)mind.stuck=0;
  }
  while(mind.path?.length&&dist(p,mind.path[0])<.22)mind.path.shift();
  const next=mind.path?.[0]||target;
  if(dist(p,target)<.22)return input(p,{yaw:target.yaw??p.yaw});
  // Detect a closed panel on this route segment and use its ordinary prompt.
  for(let i=0;i<doors.length;i++){
    if(s.open[i])continue;
    const [x,z]=doors[i],door={x,z};
    if(dist(p,door)>1.65)continue;
    const n=Math.max(1,Math.ceil(Math.min(2,dist(p,next))/.15)),d=dist(p,next);
    if(d<.01)continue;
    let crosses=false;
    for(let j=1;j<=n;j++){
      const u=Math.min(1,j*.15/d);
      if(panelHit(s,i,p.x+(next.x-p.x)*u,p.z+(next.z-p.z)*u,.37)){crosses=true;break;}
    }
    if(crosses){
      const use=offer(s,p,"Open door",aim(p,door));
      if(use)return use;
    }
  }
  return input(p,{z:-1,yaw:aim(p,next),run:!!plan.run&&p.energy>32&&dist(p,next)>1.2});
}
// Reused by local matches and authoritative rooms. Only the caller supplies
// the roster; controller memory never enters snapshots or reconnect tokens.
export function createBotController(s,difficulty="normal"){
  const ai=Object.hasOwn(difficulties,difficulty)?difficulties[difficulty]:difficulties.normal;
  const minds=new Map(s.players.filter(p=>p.bot).map((p,i)=>[
    p.id,{wait:p.hunter?3+ai.pause:1+(s.botMatch?p.id:i+1)*.55}
  ]));
  return function stepBot(p,dt=.04){
    if(!active(p)||!minds.has(p.id))return;
    const mind=minds.get(p.id);
    let control;
    if(p.gesture||p.vault||p.cover)control=input(p);
    else if(p.hidden!=null)control=request(p,"Leave hiding place");
    else if(p.camera)control=request(p,"Leave camera");
    else {
      const plan=p.hunter?hunter(s,p,mind,ai,dt):investigator(s,p,mind,dt);
      const tag=plan?.target?.tag;
      if(!p.hunter&&tag&&tag!=="evade"&&mind.task!==tag){
        mind.task=tag;
        mind.wait=Math.max(mind.wait||0,ai.pause);
      }
      mind.wait=Math.max(0,(mind.wait||0)-dt);
      control=mind.wait>0&&!plan?.use&&tag!=="evade"?input(p):steerBot(s,p,mind,plan,ai,dt);
    }
    move(s,p,control,dt);
    if(control.use){
      const choice=action(s,p);
      if(choice&&choice[0]===control.expected)choice[1]();
    }
  };
}
export function createBotMatch({side="investigator",bots=5,difficulty="normal"}={}){
  const count=Number.isInteger(bots)?Math.max(1,Math.min(5,bots)):5;
  const s=start(Array.from({length:count+1},(_,i)=>i));
  const human=s.players[side==="silencer"?0:1];
  for(const p of s.players)if(p!==human)p.bot=true;
  s.botMatch=true;
  const stepBot=createBotController(s,difficulty);
  function tick(k,dt=.04){
    if(s.end)return;
    for(const p of s.players){
      if(!active(p))continue;
      if(p.bot)stepBot(p,dt);
      else {
        move(s,p,k,dt);
        if(k.use)action(s,p)?.[1]();
      }
    }
    resolve(s,dt);
  }
  return {state:s,human,tick};
}
