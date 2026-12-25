import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { upgradeGate } from "./limits.js";

const cookieName = "__Host-noir";
const digest = value => createHash("sha256").update(value).digest();
const headers = "Path=/; Secure; HttpOnly; SameSite=Lax";
const tokenFrom = req => {
  const matches = String(req.headers.cookie || "").split(";").map(s=>s.trim())
    .filter(s=>s.startsWith(cookieName+"="));
  if(matches.length !== 1) return null;
  const token = matches[0].slice(cookieName.length+1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
};

export function accessOptions(env=process.env) {
  const origin=env.NOIR_PUBLIC_ORIGIN, direct=env.NOIR_ACCESS_KEY, file=env.NOIR_ACCESS_KEY_FILE;
  if (origin===undefined && direct===undefined && file===undefined) return null;
  let url;
  try { url=new URL(origin); } catch {}
  if (!url || url.protocol!=="https:" || url.origin!==origin)
    throw Error("NOIR_PUBLIC_ORIGIN must be an exact HTTPS origin");
  if ((direct===undefined)===(file===undefined))
    throw Error("Set exactly one of NOIR_ACCESS_KEY or NOIR_ACCESS_KEY_FILE");
  const key=direct ?? readFileSync(file,"utf8").replace(/\r?\n$/,"");
  if (key.length < 32 || key.length > 512)
    throw Error("NOIR access key must be 32–512 characters; generate a random secret");
  return {origin,key};
}

function loginPage(nonce) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOIR · Private access</title>
<style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#101113;color:#e9e1cf;font:16px system-ui;padding:24px}main{width:min(100%,390px);padding:32px;border:1px solid #584b31;background:#17191b}h1{font:44px Georgia,serif;letter-spacing:8px;margin:0 0 16px}p{color:#bab6ad;line-height:1.55}label{display:block;margin:24px 0 8px}input,button{font:inherit;width:100%;padding:13px;border:1px solid #827453;border-radius:4px}input{background:#101113;color:#fff}button{margin-top:14px;background:#d2bb83;color:#17191b;cursor:pointer;font-weight:600}button:disabled{opacity:.5}#status{min-height:2em;color:#ead29d}</style>
<main><h1>NOIR</h1><p>Ask the host for a guest link or a 12-character guest pass. Hosts can use their private access key.</p>
<form id="login"><label for="key">Access key or guest pass</label><input id="key" type="password" maxlength="512" autocomplete="current-password" required autofocus><button>Enter the hotel</button><p id="status" role="status" aria-live="polite"></p></form></main>
<script nonce="${nonce}">const form=document.getElementById("login"),key=document.getElementById("key"),notice=document.getElementById("status"),button=form.querySelector("button");const invite=/^#[A-Z0-9]{6}[.]([A-Z2-9]{12})$/.exec(location.hash);
if(invite){
  key.value=invite[1];
  history.replaceState(null,"","/");
  button.textContent="Join room "+invite[0].slice(1,7);
  button.focus();
}
form.addEventListener("submit",async event=>{
  event.preventDefault();
  button.disabled=true;
  notice.textContent="Checking access…";
  try{
    const response=await fetch("/access/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:key.value})});
    if(response.ok){
      key.value="";
      const code=response.headers.get("X-Noir-Room");
      if(code) history.replaceState(null,"","/#"+code+"!");
      location.reload();
      return;
    }
    notice.textContent=response.status===429?"Too many attempts. Wait a moment and try again.":response.status===503?"The hotel is at capacity. Try again later.":"Access denied. Check the key or ask for a fresh pass to an open room.";
  }catch{notice.textContent="Connection failed. Try again."}
  finally{button.disabled=false}
});</script></html>`;
}

// A private group gate, not an account system. Keys are compared as fixed-size
// digests; random bearer sessions are held in bounded memory and expire.
export function createAccess({origin,key,ttlMs=12*60*60*1000,maxSessions=2048,now=Date.now,
  attempts={rate:1,burst:20,globalRate:2,globalBurst:40}}) {
  const host=new URL(origin).host, secret=digest(key), sessions=new Map(), gate=upgradeGate(attempts);
  const correctHost=req=>String(req.headers.host||"").toLowerCase()===host;
  const correctOrigin=req=>correctHost(req)&&req.headers.origin===origin;
  let roomService;
  const valid=session=>!!session && session.expires>now() && sessions.get(session.token)===session &&
    (!session.guestRoom || roomService?.hasRoom(session.code,session.guestRoom));
  function lookup(req) {
    if(!correctHost(req)) return null;
    const session=sessions.get(tokenFrom(req));
    return valid(session)?session:null;
  }
  function sweep() {
    for(const [token,session] of sessions) if(!valid(session)) sessions.delete(token);
  }
  return {
    valid, lookup,
    upgrade(req) { return correctOrigin(req) ? lookup(req) : null; },
    mount(app,jsonParser,rooms) {
      roomService=rooms;
      app.use((req,res,next)=>{
        res.set("Cache-Control","no-store");
        res.set("X-Content-Type-Options","nosniff");
        res.set("Referrer-Policy","no-referrer");
        if(!correctHost(req)) return res.sendStatus(421);
        next();
      });
      app.post(["/access/login","/access/invite"],(req,res,next)=>{
        if(!correctOrigin(req)) return res.sendStatus(403);
        if(!gate.allow(req.socket.remoteAddress||"unknown")) return res.sendStatus(429);
        if(!req.is("application/json")) return res.sendStatus(415);
        next();
      },jsonParser,(req,res)=>{
        let session=lookup(req);
        if(req.path==="/access/invite"){
          const pass=rooms?.issuePass(req.body?.code,session,now());
          return pass ? res.json({pass}) : res.sendStatus(403);
        }
        const input=req.body?.key;
        if(typeof input!=="string" || input.length>512) return res.sendStatus(401);
        sweep();
        const member=timingSafeEqual(digest(input),secret);
        if(!session || session.guestRoom){
          if(!session && sessions.size>=maxSessions) return res.sendStatus(503);
          const guest=member ? null : rooms?.redeemPass(input.trim().toUpperCase(),now());
          if(!member && !guest) return res.sendStatus(401);
          if(session) sessions.delete(session.token);
          if(guest) res.set("X-Noir-Room",guest.code);
          const token=randomBytes(32).toString("hex");
          session={token,expires:now()+ttlMs,...guest};
          sessions.set(token,session);
        }
        else if(!member) return res.sendStatus(401);
        res.set("Set-Cookie",`${cookieName}=${session.token}; ${headers}; Max-Age=${Math.max(1,Math.ceil((session.expires-now())/1000))}`);
        res.sendStatus(204);
      });
      app.post("/access/logout",(req,res)=>{
        if(!correctOrigin(req)) return res.sendStatus(403);
        const session=lookup(req);
        if(session) sessions.delete(session.token);
        res.set("Set-Cookie",`${cookieName}=; ${headers}; Max-Age=0`).sendStatus(204);
      });
      app.use((req,res,next)=>{
        if(lookup(req)) return next();
        if(req.method==="GET"&&req.path==="/") {
          const nonce=randomBytes(18).toString("base64");
          res.set("Content-Security-Policy",`default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`);
          return res.type("html").send(loginPage(nonce));
        }
        res.sendStatus(401);
      });
    }
  };
}
