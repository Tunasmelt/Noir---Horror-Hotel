// Measure real presentation intervals, without changing simulation timing.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
const port=3526;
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
 await p.getByRole("button",{name:/Play with bots/}).click();
 const t=Date.now();
 await p.getByText("Start bot match").click();
 await p.locator("aside strong").waitFor({timeout:120000});
 console.log({quality,chosen,firstHudMs:Date.now()-t});
 console.log(await p.evaluate(async()=>{
 const canvas=document.querySelector("canvas"),frames=[];
 let last=await new Promise(requestAnimationFrame);
 for(let i=0;i<40;i++){
 const t=await new Promise(requestAnimationFrame);
 if(i>=6)frames.push(t-last);last=t;
 }
 frames.sort((a,b)=>a-b);
 return {width:canvas.width,height:canvas.height,median:Math.round(frames[16]),p90:Math.round(frames[30]),fps:+(34000/frames.reduce((a,b)=>a+b,0)).toFixed(2)};
 }));
 await p.close();
 }
}finally{await browser?.close();server.kill();}
