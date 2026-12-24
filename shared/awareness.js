import {dist,visible} from "./world.js";
import {sameLevel} from "./levels.js";
import {bell,bellMix} from "./bell.js";
import {pantry} from "./fixtures.js";
import {routeClear} from "./botNav.js";

export function detects(s,p,q,range){
  if(!sameLevel(p,q)||q.hidden!=null||q.cover||q.out||q.caught)return false;
  const d=dist(p,q);
  if(d<1.6)return visible(s,p,q);
  const facing=((p.x-q.x)*Math.sin(p.yaw)+(p.z-q.z)*Math.cos(p.yaw))/d;
  return facing>-.18 && d<range*(s.dark>0&&!q.light ? .43 : q.low&&!q.light ? .68 : 1) && visible(s,p,q);
}

// Record a sound once, keeping only its source and a short search window.
export function listen(s,p,mind,dt){
  mind.listenTime=Math.max(0,(mind.listenTime||0)-dt);
  if(s.bell&&mind.bell!==s.bell.seq&&sameLevel(p,bell)&&bellMix(s,p,p.yaw)){
    mind.bell=s.bell.seq;
    mind.sound={x:bell.x,z:-5.5,tag:"bell"};
    mind.listenTime=6;
  }
  if(s.timer?.remaining<=8&&s.timer.remaining>6.4&&mind.timer!==s.timer.seq&&
     sameLevel(p,pantry)&&dist(p,pantry)<=18){
    mind.timer=s.timer.seq;
    mind.sound={x:pantry.x-.95,z:pantry.z,tag:"timer"};
    mind.listenTime=8;
  }
  if(mind.listenTime>0&&sameLevel(p,mind.sound)&&dist(p,mind.sound)>.65)return mind.sound;
  mind.listenTime=0;
}

// Prefer open escape lanes that break sight. Never step through closed panels.
export function escapeLane(s,p,threat){
  let best,score=dist(p,threat)+.35;
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    const q={x:p.x+2.4*Math.cos(angle),z:p.z+2.4*Math.sin(angle),tag:"evade"};
    const distance=dist(q,threat);
    if(distance<=dist(p,threat)||!routeClear(s,p,q)||
       s.players.some(a=>a!==p&&!a.out&&a.hidden==null&&dist(a,q)<.8))continue;
    const value=distance+(visible(s,threat,q)?0:3);
    if(value>score){best=q;score=value;}
  }
  return best;
}
