import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { upgradeGate } from "./limits.js";
import { adminDashboard, adminLogin } from "./adminPage.js";

const digest=value=>createHash("sha256").update(value).digest();
const localHosts=new Set(["localhost","127.0.0.1","[::1]"]);
const loopback=address=>["127.0.0.1","::1","::ffff:127.0.0.1"].includes(address);
export function adminOptions(env=process.env,access=null){
  const direct=env.NOIR_ADMIN_PASSWORD,file=env.NOIR_ADMIN_PASSWORD_FILE;
  if(direct===undefined&&file===undefined)return null;
  if(direct!==undefined&&file!==undefined)throw Error("Set exactly one admin password or password file");
  const password=direct??readFileSync(file,"utf8").replace(/\r?\n$/,"");
  if(password.length<24||password.length>512)throw Error("Admin password must be 24–512 characters; generate a random secret");
  if(password===env.NOIR_ACCESS_KEY || (access && password===access.key))throw Error("Admin password must differ from the player access key");
  return {password,origin:access?.origin||null};
}
function validCommand(x){
  if(!x||typeof x!=="object"||Array.isArray(x))return false;
  const keys=Object.keys(x).sort().join(",");
  if(x.action==="admission")return keys==="action,paused"&&typeof x.paused==="boolean";
  if(typeof x.code!=="string"||!/^[A-Z0-9]{6}$/.test(x.code))return false;
  if(x.action==="pause")return keys==="action,code,paused"&&typeof x.paused==="boolean";
  if(x.action==="kick")return keys==="action,code,seat"&&Number.isSafeInteger(x.seat)&&x.seat>0;
  return (x.action==="end"||x.action==="close")&&keys==="action,code";
}
export function mountAdmin(app,config,rooms,jsonParser,{
  now=Date.now,ttlMs=4*60*60*1000,maxSessions=16,
  attempts={rate:.2,burst:5,globalRate:1,globalBurst:15},
  version="0.16.39",
}={}){
  // Entire prefix is handled before the player gate and never falls through
  // to public static files. Disabled administration looks like a missing URL.
  const secure=!!config?.origin,name=secure?"__Secure-noir-admin":"noir-admin-local",
    cookieAttrs="Path=/admin; HttpOnly; SameSite=Strict"+(secure?"; Secure":"");
  const sessions=new Map(),audit=[],gate=upgradeGate(attempts),
    secret=config?digest(config.password):null;
  function origin(req){
    if(!config)return null;
    if(secure)return String(req.headers.host||"").toLowerCase()===new URL(config.origin).host.toLowerCase()?config.origin:null;
    // Cleartext administration is only for a browser on the same machine.
    // Do not trust forwarded headers, private-network addresses or arbitrary Host.
    if(!loopback(req.socket.remoteAddress)||["forwarded","x-forwarded-for","x-forwarded-host","x-forwarded-proto"].some(k=>req.headers[k]))return null;
    try{
      const u=new URL("http://"+req.headers.host);
      if(localHosts.has(u.hostname)&&u.host===String(req.headers.host).toLowerCase()&&u.pathname==="/"&&!u.username&&!u.password)return u.origin;
    }catch{}
    return null;
  }
  function sweep(){
    for(const [token,s] of sessions)if(s.expires<=now())sessions.delete(token);
  }
  function lookup(req){
    const matches=String(req.headers.cookie||"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(name+"="));
    if(matches.length!==1)return null;
    const token=matches[0].slice(name.length+1);
    if(!/^[a-f0-9]{64}$/.test(token))return null;
    sweep();return sessions.get(token)||null;
  }
  function secured(req,res,next){
    res.set("Cache-Control","no-store");
    res.set("X-Content-Type-Options","nosniff");
    res.set("Referrer-Policy","no-referrer");
    res.set("X-Frame-Options","DENY");
    if(!origin(req))return res.sendStatus(404);
    next();
  }
  const sameOrigin=(req,res,next)=>req.headers.origin===origin(req)?next():res.sendStatus(403);
  const authorized=(req,res,next)=>lookup(req)?next():res.sendStatus(401);
  const json=(req,res,next)=>req.is("application/json")?next():res.sendStatus(415);
  app.use("/admin",secured);
  app.get("/admin",(req,res)=>{
    const nonce=randomBytes(18).toString("base64");
    res.set("Content-Security-Policy",`default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`);
    res.type("html").send(lookup(req)?adminDashboard(nonce):adminLogin(nonce));
  });
  app.post("/admin/login",sameOrigin,(req,res,next)=>{
    gate.sweep(performance.now());
    if(!gate.allow(req.socket.remoteAddress||"unknown"))return res.sendStatus(429);
    next();
  },json,jsonParser,(req,res)=>{
    const password=req.body?.password;
    if(typeof password!=="string"||Object.keys(req.body).length!==1||password.length>512||
      !timingSafeEqual(digest(password),secret))return res.sendStatus(401);
    sweep();const previous=lookup(req);
    if(previous)sessions.delete(previous.token);
    if(sessions.size>=maxSessions)return res.sendStatus(503);
    const token=randomBytes(32).toString("hex");
    sessions.set(token,{token,expires:now()+ttlMs});
    res.set("Set-Cookie",`${name}=${token}; ${cookieAttrs}; Max-Age=${Math.ceil(ttlMs/1000)}`).sendStatus(204);
  });
  app.post("/admin/logout",sameOrigin,authorized,(req,res)=>{
    sessions.delete(lookup(req).token);
    res.set("Set-Cookie",`${name}=; ${cookieAttrs}; Max-Age=0`).sendStatus(204);
  });
  app.get("/admin/api/status",authorized,(req,res)=>{
    const memory=process.memoryUsage();
    res.json({stats:rooms.stats(),rooms:rooms.adminRooms(),audit,
      process:{version,uptime:Math.floor(process.uptime()),rssMiB:+(memory.rss/1048576).toFixed(1),
        heapMiB:+(memory.heapUsed/1048576).toFixed(1)}});
  });
  app.post("/admin/api/action",sameOrigin,authorized,json,jsonParser,(req,res)=>{
    if(!validCommand(req.body))return res.sendStatus(400);
    if(!rooms.adminAction(req.body))return res.sendStatus(409);
    const {action,code,seat,paused}=req.body;
    audit.unshift({at:now(),action:action==="admission"?(paused?"Pause new rooms":"Resume new rooms"):action==="pause"?(paused?"Pause round":"Resume round"):action,code,seat});
    if(audit.length>100)audit.pop();
    res.sendStatus(204);
  });
  app.use("/admin",(_,res)=>res.sendStatus(404));
}
