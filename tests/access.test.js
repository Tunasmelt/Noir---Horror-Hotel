import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, request as httpRequest } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import express from "express";
import WebSocket from "ws";
import { accessOptions, createAccess } from "../server/access.js";
import { attachRooms } from "../server/rooms.js";

const origin="https://hotel.invalid", host="hotel.invalid", key="test-only-long-random-looking-secret-1234567";
const wait=async fn=>{const end=Date.now()+3000;while(!fn()){assert.ok(Date.now()<end,"wait timed out");await sleep(15);}};
async function setup(t, options={}) {
  const app=express(), server=createServer(app), access=createAccess({origin,key,...options});
  const rooms=attachRooms(server,{access});
  access.mount(app,express.json({limit:"1kb"}),rooms);
  app.get("/",(_,res)=>res.send("game"));
  app.get("/asset",(_,res)=>res.send("asset"));
  app.use((error,req,res,next)=>res.sendStatus(error.status||500));
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const url="http://127.0.0.1:"+server.address().port;
  const sockets=[];
  t.after(async()=>{
    for(const ws of sockets) ws.terminate();
    server.closeAllConnections(); await new Promise(resolve=>server.close(resolve));
  });
  function request(path,opts={}) {
    return new Promise((resolve,reject)=>{
      const req=httpRequest(url+path,{method:opts.method||"GET",headers:{host,...opts.headers}},res=>{
        const chunks=[];res.on("data",chunk=>chunks.push(chunk));res.on("end",()=>{
          const headers=new Headers();
          for(const [name,value] of Object.entries(res.headers)) for(const v of Array.isArray(value)?value:[value]) headers.append(name,v);
          resolve(new Response(res.statusCode===204?null:Buffer.concat(chunks),{status:res.statusCode,headers}));
        });
      });
      req.on("error",reject);req.end(opts.body);
    });
  }
  async function login(options={}) {
    return request("/access/login",{method:"POST",body:JSON.stringify({key:options.key??key}),headers:{"content-type":"application/json",origin:options.origin??origin,...(options.headers||{})}});
  }
  const cookie=r=>r.headers.get("set-cookie")?.split(";")[0];
  function connect(path,token,session,headers={}) {
    const ws=new WebSocket(url.replace("http","ws")+path,token||[],{headers:{host,origin,...(session?{cookie:session}:{}),...headers}});
    sockets.push(ws);ws.on("error",()=>{});
    ws.on("message",buf=>ws.state=JSON.parse(buf));
    return ws;
  }
  async function status(path,session,headers) {
    const ws=connect(path,null,session,headers);
    return new Promise((resolve,reject)=>{ws.once("unexpected-response",(_,res)=>{res.resume();resolve(res.statusCode);});ws.once("open",()=>reject(Error("Unexpected successful upgrade")));});
  }
  return {request,login,cookie,connect,status,rooms};
}

test("hosted access configuration fails closed and requires an exact HTTPS origin plus one strong key",()=>{
  assert.equal(accessOptions({}),null);
  for(const opts of [{NOIR_PUBLIC_ORIGIN:""},{NOIR_PUBLIC_ORIGIN:origin},{NOIR_ACCESS_KEY:key},{NOIR_PUBLIC_ORIGIN:"http://hotel.invalid",NOIR_ACCESS_KEY:key},
    {NOIR_PUBLIC_ORIGIN:origin+"/",NOIR_ACCESS_KEY:key},{NOIR_PUBLIC_ORIGIN:origin,NOIR_ACCESS_KEY:"short"},
    {NOIR_PUBLIC_ORIGIN:origin,NOIR_ACCESS_KEY:key,NOIR_ACCESS_KEY_FILE:"unused"}])
    assert.throws(()=>accessOptions(opts));
  assert.deepEqual(accessOptions({NOIR_PUBLIC_ORIGIN:origin,NOIR_ACCESS_KEY:key}),{origin,key});
});

test("login page, wrong key, cookie attributes, CSRF and protected resources", {timeout:10000},async t=>{
  const h=await setup(t);
  const root=await h.request("/");
  assert.equal(root.status,200);assert.match(await root.text(),/Enter the hotel/);
  assert.match(root.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  assert.equal(root.headers.get("cache-control"),"no-store");
  assert.equal((await h.request("/asset")).status,401);
  assert.equal((await h.login({key:"incorrect"})).status,401);
  assert.equal((await h.login({origin:"https://else.invalid"})).status,403);
  assert.equal((await h.login({headers:{host:"else.invalid"}})).status,421);
  const result=await h.login();
  assert.equal(result.status,204);
  const set=result.headers.get("set-cookie");
  for(const part of ["__Host-noir=","Secure","HttpOnly","SameSite=Lax","Path=/","Max-Age="])
    assert.ok(set.includes(part),part);
  assert.ok(!set.includes(key));
  const cookie=h.cookie(result);
  assert.equal(await (await h.request("/",{headers:{cookie}})).text(),"game");
  assert.equal(await (await h.request("/asset",{headers:{cookie}})).text(),"asset");
  assert.equal((await h.request("/asset",{headers:{cookie:cookie+"; "+cookie}})).status,401);
  assert.equal((await h.request("/access/logout",{method:"POST",headers:{cookie,origin:"https://else.invalid"}})).status,403);
  assert.equal((await h.request("/asset",{headers:{cookie}})).status,200);
});

test("hosted upgrade rejects missing cookie and bad origin; resumes only in the original session", {timeout:10000},async t=>{
  const h=await setup(t);
  const a=h.cookie(await h.login()),b=h.cookie(await h.login());
  assert.equal(await h.status("/room/TEST01?create=1"),403);
  assert.equal(await h.status("/room/TEST01?create=1",a,{origin:"https://else.invalid"}),403);
  assert.equal(await h.status("/room/TEST01?create=1",a,{origin:""}),403);
  const hostWs=h.connect("/room/TEST01?create=1",null,a);
  await once(hostWs,"open");await wait(()=>hostWs.state?.count===1);
  const guest=h.connect("/room/TEST01",null,b);
  await once(guest,"open");await wait(()=>guest.state?.count===2);
  hostWs.send('{"start":true}');await wait(()=>guest.state?.s);
  const id=guest.state.id,token="resume."+guest.state.token;
  guest.terminate();await wait(()=>hostWs.state.paused);
  const hijack=h.connect("/room/TEST01",token,a);
  assert.equal((await once(hijack,"close"))[0],4005);
  const resumed=h.connect("/room/TEST01",token,b);
  await once(resumed,"open");await wait(()=>resumed.state?.s&&!resumed.state.paused);
  assert.equal(resumed.state.id,id);
  const closed=once(resumed,"close");
  assert.equal((await h.request("/access/logout",{method:"POST",headers:{cookie:b,origin}})).status,204);
  assert.equal((await closed)[0],4012);
  await wait(()=>hostWs.state.s.end);
  assert.equal(h.rooms.stats().reservedSeats,0);
  assert.equal(await h.status("/room/TEST01",b),403);
});

test("expired sessions stop open sockets, reject handshakes, and free bounded session capacity", {timeout:10000},async t=>{
  let now=1000;
  const h=await setup(t,{ttlMs:1000,maxSessions:1,now:()=>now});
  const a=h.cookie(await h.login());
  assert.equal((await h.login()).status,503);
  const ws=h.connect("/room/EXPIRE?create=1",null,a);
  await once(ws,"open");await wait(()=>ws.state);
  const closed=once(ws,"close");now=2001;
  assert.equal((await closed)[0],4012);
  assert.equal((await h.request("/asset",{headers:{cookie:a}})).status,401);
  assert.equal(await h.status("/room/EXPIRE?create=1",a),403);
  assert.equal((await h.login()).status,204);
});

test("login attempts and body size are bounded; graceful drain blocks new rooms", {timeout:10000},async t=>{
  const h=await setup(t,{attempts:{rate:0,burst:3,globalRate:0,globalBurst:3}});
  assert.equal((await h.request("/access/login",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({key:"x".repeat(2000)})})).status,413);
  assert.equal((await h.login({key:"wrong"})).status,401);
  const a=h.cookie(await h.login());
  assert.ok(a);
  assert.equal((await h.login()).status,429);
  const ws=h.connect("/room/DRAIN1?create=1",null,a);
  await once(ws,"open");await wait(()=>ws.state);
  const closed=once(ws,"close");await h.rooms.drain();
  assert.equal((await closed)[0],4013);
  assert.equal(await h.status("/room/DRAIN2?create=1",a),503);
  assert.equal(h.rooms.stats().acceptingNewRooms,false);
});

test("only a host can issue passes, bounded by time, admissions and room instance",async t=>{
  let now=100;
  const h=await setup(t,{now:()=>now,attempts:{rate:20,burst:60,globalRate:30,globalBurst:80}});
  const hostCookie=h.cookie(await h.login()), other=h.cookie(await h.login());
  const hostSocket=h.connect("/room/INV123?create=1",null,hostCookie);
  const second=h.connect("/room/SECOND?create=1",null,other);
  await wait(()=>hostSocket.state && second.state);
  const issue=(cookie=hostCookie,site=origin)=>h.request("/access/invite",{
    method:"POST",headers:{origin:site,cookie,"content-type":"application/json"},body:JSON.stringify({code:"INV123"})
  });
  assert.equal((await issue(other)).status,403);
  assert.equal((await issue(hostCookie,"https://else.invalid")).status,403);
  const first=await (await issue()).json();
  const next=await (await issue()).json();
  assert.match(next.pass,/^[A-Z2-9]{12}$/);
  assert.equal((await h.login({key:first.pass})).status,401);
  now+=600000;
  assert.equal((await h.login({key:next.pass})).status,401);
  const {pass}=await (await issue()).json();
  const login=await h.login({key:pass.toLowerCase()});
  assert.equal(login.headers.get("X-Noir-Room"),"INV123");
  const guest=h.cookie(login);
  assert.equal((await issue(guest)).status,403);
  for(let i=1;i<5;i++) assert.equal((await h.login({key:pass})).status,204);
  assert.equal((await h.login({key:pass})).status,401);
  for(const path of ["/room/SECOND","/room/CREATE?create=1"]){
    const [code]=await once(h.connect(path,null,guest),"close");
    assert.equal(code,4003);
  }
  const player=h.connect("/room/INV123",null,guest);
  await wait(()=>player.state);
  player.close();await once(player,"close");
  hostSocket.close();await once(hostSocket,"close");
  const recreated=h.connect("/room/INV123?create=1",null,hostCookie);
  await wait(()=>recreated.state);
  assert.equal(await h.status("/room/INV123",guest),403);
  assert.equal((await h.request("/asset",{headers:{cookie:guest}})).status,401);
});
