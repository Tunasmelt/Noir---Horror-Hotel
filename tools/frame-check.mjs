// Measure real presentation intervals, without changing simulation timing.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
const port=3526;
const moving=process.env.MOVING==="1", room=process.env.ROOM==="1";
const server=spawn(process.execPath,["server/index.js"],{env:{PORT:String(port),NOIR_BIND_HOST:"127.0.0.1"},stdio:["ignore","pipe","inherit"]});
let browser;
try{
 await Promise.race([
   once(server.stdout,"data"),
   once(server,"exit").then(()=>{throw Error("Frame check server failed to start")})
 ]);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
 for(const quality of process.argv.length>2 ? process.argv.slice(2) : ["auto"]){
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.goto("http://127.0.0.1:"+port+"/?stats=1&quality="+quality);
 const chosen=await p.getByLabel("Graphics",{exact:true}).inputValue();
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 if(room){
   await p.getByRole("button",{name:/Create private room/}).click();
   await p.getByLabel("Fill empty seats with bots").click();
   await p.getByText(/1 human . 5 AI/).waitFor();
 }else await p.getByRole("button",{name:/Play with bots/}).click();
 const t=Date.now();
 await p.getByText(room?"Start round":"Start bot match",{exact:true}).click();
 await p.locator("aside strong").waitFor({timeout:120000});
 console.log({quality,chosen,room,moving,firstHudMs:Date.now()-t});
 const sample=p.evaluate(async moving=>{
   const canvas=document.querySelector("canvas"),frames=[];
   const gl=canvas.getContext("webgl2");
   const debug=gl.getExtension("WEBGL_debug_renderer_info");
   const renderer=debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
   // Count at most one submitted game frame per display callback, even
   // when the hotel, hands and shadows have separate passes.
   let submitted=false,last,first;
   const methods=["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"];
   for(const name of methods){
     const fn=gl[name];
     gl[name]=function(...args){
       if(args[name.startsWith("drawElements")?1:2]>0)submitted=true;
       return fn.apply(this,args);
     };
   }
   try{
     let warmup=6;
     const start=performance.now();
     do{
       const t=await new Promise(requestAnimationFrame);
       if(t-start>120000 || !canvas.isConnected)throw Error("Incomplete gameplay sample");
       if(!submitted)continue;
       submitted=false;
       if(last!==undefined && warmup--<=0){
         first??=last;
         frames.push(t-last);
       }
       last=t;
     }while(moving ? !first || last-first<12000 : frames.length<34);
   }finally{for(const name of methods)delete gl[name];}
   frames.sort((a,b)=>a-b);
   const n=frames.length;
   return {renderer,width:canvas.width,height:canvas.height,frames:n,ms:Math.round(last-first),
     median:Math.round((frames[(n-1)>>1]+frames[n>>1])/2),
     p90:Math.round(frames[Math.ceil(.9*n)-1]),over50:frames.filter(t=>t>50).length,
     fps:+(1000*n/(last-first)).toFixed(2)};
 },moving);
 if(moving){
   const hold=async(key,ms)=>{
     await p.keyboard.down(key);
     await p.waitForTimeout(ms);
     await p.keyboard.up(key);
   };
   await hold("w",1100);
   await hold("ArrowRight",1400);
   await p.keyboard.press("f");
   await hold("s",700);
   await hold("ArrowLeft",1500);
   await p.keyboard.press("f");
   await hold("c",1000);
   await hold("ArrowRight",2900);
   await hold("a",500);
 }
 console.log(await sample);
 if(errors.length)throw Error(errors.join("\n"));
 await p.close();
 }
}finally{await browser?.close();server.kill();}
