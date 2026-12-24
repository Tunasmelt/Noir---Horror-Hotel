import test from "node:test";
import assert from "node:assert/strict";
import {createServer,request} from "node:http";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import express from "express";
import WebSocket from "ws";
import {adminOptions,mountAdmin} from "../server/admin.js";
import {createAccess} from "../server/access.js";
import {attachRooms} from "../server/rooms.js";
const password="test-only-administrator-passphrase-123456789", group="test-only-game-group-secret-9876543210";
const hosted="https://hotel.invalid";
async function wait(fn){
 const deadline=Date.now()+5000;while(!fn()){assert.ok(Date.now()<deadline,"wait timeout");await sleep(10);}
}
async function setup(t,{enabled=true,secure=false,...options}={}){
 const app=express(),server=createServer(app),access=secure?createAccess({origin:hosted,key:group}):null;
 const rooms=attachRooms(server,{access});
 mountAdmin(app,enabled?{password,origin:secure?hosted:null}:null,rooms,express.json({limit:"2kb",strict:true}),options);
 if(access)access.mount(app,express.json({limit:"1kb"}));
 app.get("/",(_,res)=>res.send("game"));
 app.use((e,req,res,next)=>res.sendStatus(e.status||500));
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const url="http://127.0.0.1:"+server.address().port, origin=secure?hosted:url,host=new URL(origin).host,sockets=[];
 t.after(async()=>{sockets.forEach(ws=>ws.terminate());server.closeAllConnections();await new Promise(r=>server.close(r));});
 function req(path,{method="GET",body,cookie,headers={}}={}){
  return new Promise((resolve,reject)=>{
   const r=request(url+path,{method,headers:{host,...(method==="POST"?{origin,"content-type":"application/json"}:{}),...(cookie?{cookie}:{}),...headers}},res=>{
    const chunks=[];res.on("data",c=>chunks.push(c));res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,text:Buffer.concat(chunks).toString()}));
   });r.on("error",reject);r.end(body===undefined?undefined:JSON.stringify(body));
  });
 }
 const login=(body={password},headers={})=>req("/admin/login",{method:"POST",body,headers});
 const cookie=r=>r.headers["set-cookie"]?.[0].split(";")[0];
 const command=(cookie,body,headers={})=>req("/admin/api/action",{method:"POST",body,cookie,headers});
 function connect(path){
  const ws=new WebSocket(url.replace("http","ws")+path);
  ws.on("message",buf=>ws.state=JSON.parse(buf));sockets.push(ws);return ws;
 }
 return {req,login,cookie,command,connect,rooms};
}
test("administrator config is disabled by default, rejects weak or reused secrets",()=>{
 assert.equal(adminOptions({}),null);
 assert.throws(()=>adminOptions({NOIR_ADMIN_PASSWORD:"short"}),/24/);
 assert.throws(()=>adminOptions({NOIR_ADMIN_PASSWORD:password,NOIR_ADMIN_PASSWORD_FILE:"ignored"}),/exactly one/);
 assert.throws(()=>adminOptions({NOIR_ADMIN_PASSWORD:group},{key:group,origin:hosted}),/differ/);
 assert.deepEqual(adminOptions({NOIR_ADMIN_PASSWORD:password},{key:group,origin:hosted}),{password,origin:hosted});
});
test("disabled and unauthorized routes reveal no protected dashboard or data",async t=>{
 const d=await setup(t,{enabled:false});
 for(const path of ["/admin","/admin/api/status"])assert.equal((await d.req(path)).status,404);
 const h=await setup(t);
 const page=await h.req("/admin");assert.match(page.text,/Admin access/);assert.doesNotMatch(page.text,/NOIR Administration/);
 assert.equal(page.headers["cache-control"],"no-store");
 assert.match(page.headers["content-security-policy"],/frame-ancestors 'none'/);
 assert.equal((await h.req("/admin/api/status")).status,401);
 assert.equal((await h.command(null,{action:"admission",paused:true})).status,401);
 assert.equal((await h.req("/admin",{headers:{host:"untrusted.invalid"}})).status,404);
 assert.equal((await h.req("/admin",{headers:{"x-forwarded-for":"203.0.113.1"}})).status,404);
 assert.equal((await h.login({password:"bad"})).status,401);
 assert.equal((await h.login({password},{origin:"https://evil.invalid"})).status,403);
 const a=await h.login(),c=h.cookie(a);
 assert.equal(a.status,204);assert.match(a.headers["set-cookie"][0],/HttpOnly; SameSite=Strict/);
 assert.match((await h.req("/admin",{cookie:c})).text,/NOIR Administration/);
 assert.equal((await h.req("/admin/api/status",{cookie:c})).status,200);
 assert.equal((await h.req("/admin/logout",{method:"POST",cookie:c,body:{}})).status,204);
 assert.equal((await h.req("/admin/api/status",{cookie:c})).status,401);
});
test("hosted administrator and player sessions are separate; expiry, throttling and CSRF are enforced",async t=>{
 let now=100;
 const h=await setup(t,{secure:true,ttlMs:1000,now:()=>now,attempts:{rate:.01,burst:3,globalRate:.01,globalBurst:3}});
 const guest=await h.req("/access/login",{method:"POST",body:{key:group}});
 assert.equal(guest.status,204);
 assert.equal((await h.req("/admin/api/status",{cookie:h.cookie(guest)})).status,401);
 assert.equal((await h.login({password:group})).status,401);
 const a=await h.login(), c=h.cookie(a);
 assert.equal(a.status,204);assert.match(a.headers["set-cookie"][0],/__Secure-noir-admin=.*; Path=\/admin; HttpOnly; SameSite=Strict; Secure/);
 assert.equal((await h.req("/",{cookie:c})).status,200);
 assert.match((await h.req("/",{cookie:c})).text,/Enter the hotel/);
 assert.equal((await h.command(c,{action:"admission",paused:true},{origin:"https://else.invalid"})).status,403);
 assert.equal((await h.command(c,{action:"admission",paused:"true"})).status,400);
 assert.equal((await h.command(c,{action:"close",code:"NOPE01",extra:1})).status,400);
 assert.equal((await h.command(c,{action:"close",code:["NOPE01"]})).status,400);
 assert.equal((await h.command(c,{action:"close",code:"NOPE01"})).status,409);
 assert.equal((await h.login({password:"wrong"})).status,401);
 assert.equal((await h.login()).status,429);
 now+=1100;
 assert.equal((await h.req("/admin/api/status",{cookie:c})).status,401);
});
test("authenticated operator manages real WebSocket rooms without revealing tokens or granting wins", {timeout:10000},async t=>{
 const h=await setup(t),c=h.cookie(await h.login());
 const host=h.connect("/room/ADMIN1?create=1");
 await once(host,"open");await wait(()=>host.state?.count===1);
 const guest=h.connect("/room/ADMIN1");await once(guest,"open");await wait(()=>guest.state?.count===2);
 host.send('{"start":true}');await wait(()=>host.state.s&&!host.state.s.end);
 const result=await h.req("/admin/api/status",{cookie:c});
 const data=JSON.parse(result.text);
 assert.equal(data.rooms[0].code,"ADMIN1");assert.equal(data.rooms[0].state,"Playing");
 assert.equal(data.stats.seats,2);
 assert.ok(!result.text.includes(host.state.token)&&!result.text.includes(guest.state.token));
 assert.ok(!result.text.includes(password));
 assert.equal((await h.command(c,{action:"pause",code:"ADMIN1",paused:true})).status,204);
 await wait(()=>host.state.operatorPaused&&guest.state.operatorPaused);
 const frozen=host.state.s.time;
 host.send(JSON.stringify({x:0,z:-1,yaw:0,seq:18}));
 await sleep(160);
 assert.equal(host.state.s.time,frozen);
 assert.equal(host.state.ack,0);
 assert.equal((await h.command(c,{action:"pause",code:"ADMIN1",paused:false})).status,204);
 await wait(()=>!host.state.paused&&host.state.s.time<frozen);
 assert.equal((await h.command(c,{action:"end",code:"ADMIN1"})).status,204);
 await wait(()=>host.state.s.end&&guest.state.s.end);
 assert.equal(host.state.s.end,"Round interrupted by operator");
 host.send('{"start":true}');await wait(()=>!host.state.s.end);
 assert.equal((await h.command(c,{action:"admission",paused:true})).status,204);
 const denied=h.connect("/room/ADMIN2?create=1");assert.equal((await once(denied,"close"))[0],4015);
 assert.equal(h.rooms.stats().admissionPaused,true);
 const removed=once(guest,"close");
 assert.equal((await h.command(c,{action:"kick",code:"ADMIN1",seat:guest.state.id})).status,204);
 assert.equal((await removed)[0],4014);await wait(()=>host.state.s.end&&host.state.count===1);
 assert.equal(h.rooms.stats().reservedSeats,0);
 const closed=once(host,"close");
 assert.equal((await h.command(c,{action:"close",code:"ADMIN1"})).status,204);
 assert.equal((await closed)[0],4014);
 assert.equal(h.rooms.stats().rooms,0);
 assert.equal((await h.command(c,{action:"admission",paused:false})).status,204);
 const newRoom=h.connect("/room/ADMIN2?create=1");await once(newRoom,"open");await wait(()=>newRoom.state?.count===1);
 const final=JSON.parse((await h.req("/admin/api/status",{cookie:c})).text);
 assert.equal(final.audit.length,7);
 assert.equal(final.rooms[0].code,"ADMIN2");
});
