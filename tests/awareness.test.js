import test from "node:test";
import assert from "node:assert/strict";
import {start} from "../shared/match.js";
import {detects,listen,escapeLane} from "../shared/awareness.js";
import {dist} from "../shared/world.js";
import {routeClear} from "../shared/botNav.js";
import {integrityGuard,hunterView} from "../server/antiCheat.js";
test("sight respects facing, reduced light, flashlight, concealment and floors",()=>{
 const s=start([1,2]),[p,q]=s.players;
 Object.assign(p,{x:2.7,z:7,yaw:0});Object.assign(q,{x:2.7,z:1,light:false});
 assert.ok(detects(s,p,q,12));s.dark=10;assert.ok(!detects(s,p,q,12));
 q.light=true;assert.ok(detects(s,p,q,12));
 p.yaw=Math.PI;assert.ok(!detects(s,p,q,12));p.yaw=0;
 q.hidden=0;assert.ok(!detects(s,p,q,12));delete q.hidden;q.x=40;assert.ok(!detects(s,p,q,100));
});
test("bell and delayed timer are localized once and expire without cross-floor cues",()=>{
 const s=start([1,2]),mind={},p={x:2,z:2,yaw:0};
 s.bell={seq:1,remaining:4};
 assert.equal(listen(s,p,mind,.04).tag,"bell");
 assert.equal(listen(s,p,mind,7),undefined);
 s.timer={seq:1,remaining:9};assert.equal(listen(s,p,mind,.04),undefined);
 s.timer.remaining=7;assert.equal(listen(s,{...p,x:40},{},.04),undefined);
 assert.equal(listen(s,p,mind,.04).tag,"timer");
 assert.equal(listen(s,p,mind,9),undefined);
});
test("escape lane gains distance on a traversable segment",()=>{
 const s=start([1,2]),[hunter,p]=s.players;
 Object.assign(hunter,{x:0,z:5});Object.assign(p,{x:0,z:7});
 const lane=escapeLane(s,p,hunter);
 assert.ok(lane&&routeClear(s,p,lane)&&dist(hunter,lane)>dist(hunter,p));
});
test("restricted snapshots preserve the roster without settled hide coordinates, notes or spot",()=>{
 const s=start([1,2]),q=s.players[1];q.hidden=4;q.note="private";
 const masked=hunterView(s).players[1];
 assert.equal(masked.hidden,-1);assert.equal(masked.id,q.id);assert.equal(masked.note,undefined);
 assert.notEqual(masked.z,q.z);assert.equal(q.hidden,4);assert.equal(q.note,"private");
 q.cover={entering:true};assert.equal(hunterView(s).players[1].cover.entering,true);
});
test("integrity strikes decay and occasional duplicate inputs are tolerated",()=>{
 const check=integrityGuard(2);
 assert.equal(check("invalid",0),false);assert.equal(check("invalid",10001),false);
 assert.equal(check("replay",10002),false);assert.equal(check("replay",10003),false);
 assert.equal(check("replay",10004),true);
});
