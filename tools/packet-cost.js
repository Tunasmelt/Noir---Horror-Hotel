// Compare only JSON encoding work. Never write live room credentials.
import {start} from "../shared/match.js";
import assert from "node:assert/strict";
import {isDeepStrictEqual} from "node:util";
const players=[1,2,3,4,5,6];
const state={count:6,s:start(players),paused:false,loading:null};
const seats=players.map(id=>({id,host:id===1,ack:17,token:"x".repeat(36)}));
function before(){return seats.map(x=>JSON.stringify({...state,...x}));}
function after(){
  const prefix=JSON.stringify(state).slice(0,-1)+",";
  return seats.map(x=>prefix+JSON.stringify(x).slice(1));
}
assert.ok(isDeepStrictEqual(before().map(x=>JSON.parse(x)),after().map(x=>JSON.parse(x))));
const runs=[[],[]];
let length=0;
for(let pass=0;pass<11;pass++){
  for(const i of pass%2?[0,1]:[1,0]){
    const fn=[before,after][i],now=performance.now();
    for(let j=0;j<1000;j++){
      state.s.time=900-j/25;
      for(const packet of fn()) length+=Buffer.byteLength(packet);
    }
    if(pass)runs[i].push(performance.now()-now);
  }
}
const median=runs.map(a=>a.sort((a,b)=>a-b)[5]);
console.log(JSON.stringify({ticksPerRun:1000,seats:6,samples:10,bytesTotal:length,originalMs:median[0],sharedMs:median[1],ratio:median[1]/median[0]}));
