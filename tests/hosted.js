// End-to-end hosted transport test against the built game. A transient,
// loopback-only CA/certificate is generated with openssl; no trust bypass.
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { request as httpsRequest } from "node:https";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import WebSocket from "ws";

const dir=await mkdtemp(join(tmpdir(),"noir-hosted-"));
try {
  const cert=join(dir,"cert.pem"), key=join(dir,"key.pem");
  execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",key,"-out",cert,
    "-days","1","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{stdio:"ignore"});
  const ca=await readFile(cert), secret=randomBytes(32).toString("hex"),adminPassword=randomBytes(32).toString("hex");
  for(const entry of ["server/index.js","play.mjs"]) {
    const reservation=createServer();reservation.listen(0,"127.0.0.1");await once(reservation,"listening");
    const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
    const origin="https://127.0.0.1:"+port;
    const child=spawn(process.execPath,[entry],{env:{...process.env,PORT:String(port),NOIR_PUBLIC_ORIGIN:origin,
      NOIR_ACCESS_KEY:secret,NOIR_ADMIN_PASSWORD:adminPassword,NOIR_TLS_CERT_FILE:cert,NOIR_TLS_KEY_FILE:key,NOIR_BIND_HOST:"127.0.0.1",
      NOIR_HEALTH_DETAIL:"0"},stdio:["ignore","pipe","inherit"]});
    const exited=once(child,"exit"), sockets=[];
    function request(path,{method="GET",headers={},body}={}) {
      return new Promise((resolve,reject)=>{
        const req=httpsRequest(origin+path,{ca,method,headers},res=>{
          const chunks=[];res.on("data",chunk=>chunks.push(chunk));res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));
        });req.on("error",reject);req.end(body);
      });
    }
    async function login() {
      const result=await request("/access/login",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({key:secret})});
      assert.equal(result.status,204);
      return result.headers["set-cookie"][0].split(";")[0];
    }
    function ws(path,cookie,token) {
      const socket=new WebSocket(origin.replace("https:","wss:")+path,token||[],{ca,headers:{origin,...(cookie?{cookie}:{})}});
      sockets.push(socket);socket.on("error",()=>{});
      socket.on("message",buf=>socket.state=JSON.parse(buf));
      return socket;
    }
    async function wait(check,stage) {
      const deadline=performance.now()+8000;
      while(!check()){assert.ok(performance.now()<deadline,stage);await sleep(15);}
    }
    try {
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error("Server did not start")),10000);
        child.stdout.on("data",buf=>{if(buf.toString().includes("NOIR listening")){clearTimeout(timeout);resolve();}});
        child.once("exit",()=>{clearTimeout(timeout);reject(Error("Server exited early"));});
      });
      assert.equal((await request("/health")).status,200);
      const anonymous=await request("/");
      assert.match(anonymous.body,/Enter the hotel/);assert.equal(anonymous.headers["cache-control"],"no-store");
      const denied=ws("/room/TLS001?create=1");
      const [_,response]=await once(denied,"unexpected-response");response.resume();assert.equal(response.statusCode,403);
      const a=await login(),b=await login();
      const adminPage=await request("/admin");
      assert.match(adminPage.body,/Admin access/);assert.doesNotMatch(adminPage.body,/NOIR Administration/);
      assert.equal((await request("/admin/api/status",{headers:{cookie:a}})).status,401);
      const adminLogin=await request("/admin/login",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({password:adminPassword})});
      assert.equal(adminLogin.status,204);
      assert.match(adminLogin.headers["set-cookie"][0],/HttpOnly; SameSite=Strict; Secure/);
      const adminCookie=adminLogin.headers["set-cookie"][0].split(";")[0];
      assert.match((await request("/admin",{headers:{cookie:adminCookie}})).body,/NOIR Administration/);
      const page=await request("/",{headers:{cookie:a}});
      assert.equal(page.status,200);assert.match(page.body,/id="root"/);assert.doesNotMatch(page.body,/Access key/);
      const asset=page.body.match(/src="([^"]+\.js)"/)[1];
      assert.equal((await request(asset)).status,401);
      const bundle=await request(asset,{headers:{cookie:a,"accept-encoding":"gzip"}});
      assert.equal(bundle.status,200);assert.match(bundle.headers["cache-control"],/private|no-store/);
      const host=ws("/room/TLS001?create=1",a);await once(host,"open");await wait(()=>host.state?.count===1,"host");
      const guest=ws("/room/TLS001",b);await once(guest,"open");await wait(()=>guest.state?.count===2,"guest");
      const peers=[host,guest];
      for(let i=0;i<4;i++) {
        const visitor=ws("/room/TLS001",await login());
        peers.push(visitor);await once(visitor,"open");
      }
      await wait(()=>peers.every(peer=>peer.state?.count===6),"six authenticated seats");
      host.send('{"start":true}');await wait(()=>peers.every(peer=>peer.state?.s?.players.length===6),"round");
      const adminStatus=await request("/admin/api/status",{headers:{cookie:adminCookie}});
      assert.equal(JSON.parse(adminStatus.body).stats.seats,6);
      assert.ok(!adminStatus.body.includes(host.state.token));
      guest.send('{"x":0,"z":0,"yaw":0.5,"seq":1}');await wait(()=>guest.state.ack===1,"ack");
      const id=guest.state.id,token="resume."+guest.state.token;guest.terminate();await wait(()=>host.state.paused,"pause");
      const resumed=ws("/room/TLS001",b,token);await once(resumed,"open");
      await wait(()=>resumed.state?.s&&!resumed.state.paused,"resume");assert.equal(resumed.state.id,id);
      const revoked=once(resumed,"close");
      assert.equal((await request("/access/logout",{method:"POST",headers:{origin,cookie:b}})).status,204);
      assert.equal((await revoked)[0],4012);
      await wait(()=>host.state.s.end,"interrupted");
      host.send('{"fillBots":true,"difficulty":"hard"}');
      await wait(()=>host.state.fillBots,"mixed configuration");
      host.send('{"start":true}');
      await wait(()=>host.state.s&&!host.state.s.end&&host.state.s.players.filter(p=>p.bot).length===1,"mixed round");
      const mixed=JSON.parse((await request("/admin/api/status",{headers:{cookie:adminCookie}})).body);
      assert.equal(mixed.stats.seats,5);assert.equal(mixed.stats.bots,1);
      assert.equal(mixed.rooms[0].seats.filter(p=>p.bot).length,1);
      assert.equal((await request("/admin/logout",{method:"POST",headers:{origin,cookie:adminCookie}})).status,204);
      assert.equal((await request("/admin/api/status",{headers:{cookie:adminCookie}})).status,401);
      const drained=once(host,"close");child.kill("SIGTERM");
      assert.equal((await drained)[0],4013);
      assert.equal((await exited)[0],0);
      console.log("PASS | "+entry+" | verified TLS certificate, invite gate, authenticated asset, six authenticated WSS players, ack, session-bound resume, group/admin separation, five humans + one AI rematch, logout, graceful termination");
    } finally {
      for(const socket of sockets)socket.terminate();
      if(child.exitCode===null){child.kill("SIGKILL");await exited;}
    }
  }
} finally {await rm(dir,{recursive:true,force:true});}
