import {createBotMatch} from "../shared/bots.js";
import {performance} from "node:perf_hooks";
for(let i=0;i<4;i++){
 const {state,human,tick}=createBotMatch({side:"silencer",bots:5});
 state.nextFault=0;
 const times=[];
 for(let step=0;step<1500&&!state.end;step++){
 const t=performance.now();
 tick({x:0,z:0,yaw:human.yaw,light:false});
 times.push(performance.now()-t);
 }
 times.sort((a,b)=>a-b);
 console.log(JSON.stringify({ticks:times.length,records:state.found.length,sent:state.sent,escaped:state.players.filter(p=>p.out).length,totalMs:Math.round(times.reduce((a,b)=>a+b,0)),p99Ms:+times[Math.floor(.99*times.length)].toFixed(2),maxMs:+times.at(-1).toFixed(2)}));
}
