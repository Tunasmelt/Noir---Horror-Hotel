// Start a disposable portable server and exercise six real WebSockets.
// No credentials or existing remote servers are used.
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import assert from "node:assert/strict";

const reservation=createServer();
reservation.listen(0,"127.0.0.1");
await once(reservation,"listening");
const port=reservation.address().port;
await new Promise(resolve=>reservation.close(resolve));
const env={...process.env};
for(const key of Object.keys(env))if(key.startsWith("NOIR_"))delete env[key];
Object.assign(env,{PORT:String(port),NOIR_BIND_HOST:"127.0.0.1"});
const server=spawn(process.execPath,["play.mjs"],{env,stdio:["ignore","pipe","inherit"]});
let ready=false, failure;
server.stdout.on("data",b=>{if(b.toString().includes("NOIR listening"))ready=true;});
server.on("error",e=>failure=e);
const exited=once(server,"exit");
let smoke;
try{
  const deadline=performance.now()+15000;
  while(!ready){
    if(failure)throw failure;
    assert.equal(server.exitCode,null,"Portable server exited before startup");
    assert.ok(performance.now()<deadline,"Portable startup timeout");
    await sleep(30);
  }
  const health=await fetch("http://127.0.0.1:"+port+"/health",{signal:AbortSignal.timeout(5000)});
  assert.ok(health.ok);
  assert.deepEqual(await health.json(),{ok:true});
  smoke=spawn(process.execPath,["tests/smoke.js"],{env,stdio:"inherit"});
  const [code]=await once(smoke,"exit");
  assert.equal(code,0,"Six-client portable smoke");
  console.log("PASS | disposable portable server, health and six-client room");
}finally{
  if(smoke?.exitCode===null)smoke.kill();
  server.kill();
  const timer=setTimeout(()=>server.kill("SIGKILL"),5000);
  try{await exited;}finally{clearTimeout(timer);}
}
