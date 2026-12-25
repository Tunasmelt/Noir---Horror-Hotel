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
  access.mount(app);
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
  return {request,cookie,connect,status,rooms};
}

test("public hosting uses only an exact HTTPS origin and tolerates legacy settings",()=>{
  assert.equal(accessOptions({}),null);
  for(const bad of ["","http://hotel.invalid",origin+"/",origin+"/room"])
    assert.throws(()=>accessOptions({NOIR_PUBLIC_ORIGIN:bad}));
  assert.deepEqual(accessOptions({NOIR_PUBLIC_ORIGIN:origin}),{origin});
  assert.deepEqual(accessOptions({NOIR_PUBLIC_ORIGIN:origin,NOIR_ACCESS_KEY:key}),{origin});
  assert.deepEqual(accessOptions({NOIR_PUBLIC_ORIGIN:origin,NOIR_ACCESS_KEY_FILE:"unused"}),{origin});
});

test("opening the game sets an anonymous cookie and has no player login routes",async t=>{
  const h=await setup(t);
  const root=await h.request("/");
  assert.equal(await root.text(),"game");
  assert.equal(root.headers.get("cache-control"),"no-store");
  const set=root.headers.get("set-cookie");
  for(const part of ["__Host-noir-play=","Secure","HttpOnly","SameSite=Lax","Path=/"])
    assert.ok(set.includes(part),part);
  const cookie=h.cookie(root);
  assert.equal((await h.request("/",{headers:{cookie}})).headers.get("set-cookie"),null);
  assert.equal((await h.request("/asset")).status,200);
  assert.equal((await h.request("/",{headers:{host:"else.invalid"}})).status,421);
  for(const path of ["login","logout","invite"])
    assert.equal((await h.request("/access/"+path,{method:"POST"})).status,404);
});

test("hosted upgrade rejects missing cookie and bad origin; resumes only in the original session", {timeout:10000},async t=>{
  const h=await setup(t);
  const a=h.cookie(await h.request("/")),b=h.cookie(await h.request("/"));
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
  resumed.close(4004,"Leave");
  await wait(()=>hostWs.state.s.end);
  assert.equal(h.rooms.stats().reservedSeats,0);
});
