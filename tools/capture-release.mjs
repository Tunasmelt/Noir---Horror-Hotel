// Run after npm run build. A dedicated loopback process serves the production files.
// Capture one rendered frame per simulation step, independent of GPU throughput.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const port=Number(process.env.CAPTURE_PORT||3571),url="http://127.0.0.1:"+port+"/?quality=lite";
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith("NOIR_")));
const server=spawn(process.execPath,["server/index.js"],{env:{...env,PORT:String(port),NOIR_BIND_HOST:"127.0.0.1"},stdio:["ignore","pipe","inherit"]});
const out=process.env.FRAMES||"previews/frames/release";
const mode=process.argv[2]||"lobby";
await mkdir(out,{recursive:true});
let browser;
try{
 await once(server.stdout,"data");
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 p.on("pageerror",e=>console.error(e.message));
 p.on("console",msg=>{if(msg.type()==="error")console.error(msg.text().slice(0,200));});
 await p.goto(url);
 const click=name=>p.getByRole("button",{name}).click();
 const shot=async name=>{await p.mouse.move(2,2);await p.screenshot({path:out+"/"+name+".jpg",quality:91,fullPage:true});};
 await p.locator("h1").waitFor();
 console.log(browser.version(),await p.evaluate(()=>!!document.createElement("canvas").getContext("webgl2")));
 if(mode==="lobby"){
  await shot("lobby");
  await click(/Play with bots/);
  await p.getByLabel("Bot difficulty").selectOption("hard");
  await p.setViewportSize({width:393,height:852});
  await shot("mobile");
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:960});
  await click(/Play with bots/);await click(/Create private room/);
  await p.getByLabel("Fill empty seats with bots").click();
  await p.getByText(/1 human .* 5 AI/).waitFor();
  await shot("room");
 }else{
  await p.setViewportSize({width:864,height:486});
  await click(/Play with bots/);
  await p.getByLabel("Bot match role").selectOption(mode);
  await p.getByLabel("Bot count").selectOption("5");
  await p.getByLabel("Bot difficulty").selectOption("hard");
  await click("Start bot match");
  await p.locator("aside strong").waitFor({timeout:90000});
  console.log(await p.locator("aside").innerText());
  await p.mouse.move(1,1);
  await p.evaluate(()=>{
    const frames=new Map();let id=0,t=performance.now();
    window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
    window.cancelAnimationFrame=i=>frames.delete(i);
    window.advanceFrame=()=>{const work=[...frames.values()];frames.clear();t+=80;for(const fn of work)fn(t);};
  });
  await p.waitForTimeout(350);
  const keys=mode==="investigator"?{6:"+w",33:"-w",34:"+ArrowRight",42:"-ArrowRight",46:"+w",64:"-w",66:"+ArrowLeft",76:"-ArrowLeft"}:{5:"+a",15:"-a",16:"+w",53:"-w",55:"+ArrowLeft",63:"-ArrowLeft",66:"+w",83:"-w",86:"+ArrowRight",96:"-ArrowRight",101:"+w",119:"-w"};
  for(let i=0;i<Number(process.env.FRAME_COUNT||125);i++){
   const key=keys[i];if(key)await p.keyboard[key[0]==="+"?"down":"up"](key.slice(1));
   if(mode==="silencer" && /E · Capture|E - Capture|E – Capture/.test(await p.locator("main").innerText()))await p.keyboard.press("e");
   await p.evaluate(()=>window.advanceFrame());
   await p.screenshot({path:out+"/"+mode+String(i).padStart(3,"0")+".jpg",quality:90});
   if(i%25===0)console.log(i,await p.locator("aside").innerText());
  }
 }
}finally{await browser?.close();server.kill();}
