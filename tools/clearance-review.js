// Staged hotel captures using the real scene, hand meshes and shared actions.
// A stale opposite-side door gesture is deliberately injected for visual review;
// this does not imply the server accepts a reach through a door.
import { chromium } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir=process.env.FRAMES||"previews/clearance";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--enable-unsafe-swiftshader"]});
try{
  const report=[];
  for(const lite of [false,true]){
    const width=lite?240:320,height=lite?500:200;
    const page=await browser.newPage({viewport:{width,height},reducedMotion:lite?"reduce":"no-preference"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",e=>{if(e.type()==="error"&&/shader|WebGL/i.test(e.text()))errors.push(e.text());});
    await page.goto((process.env.NOIR_URL||"http://localhost:3000")+"/?quality="+(lite?"lite":"full"));
    await page.exposeFunction("saveClearance",(name,data)=>writeFile(dir+"/"+name+".png",Buffer.from(data.split(",")[1],"base64")));
    const base=process.env.CARRY_ONLY?"data:image/png;base64,"+(await readFile(dir+"/"+(lite?"lite":"full")+".png")).toString("base64"):null;
    const rows=await page.evaluate(async({lite,width,height,base})=>{
      const {createScene}=await import("/src/engine/scene.js");
      const {action,start,resolve}=await import("/shared/match.js");
      const {aimPoint}=await import("/shared/props.js");
      const {interactionClearance}=await import("/src/engine/interactionClearance.js");
      const {inspection}=await import("/src/engine/inspection.js");
      const canvas=document.createElement("canvas");let camera,clock=10000;
      performance.now=()=>clock;
      const scene=createScene(canvas,false,e=>{throw e;},(_,__,c)=>camera=c,true,true);
      const sheet=document.createElement("canvas");sheet.width=3*width+32;sheet.height=2*(height+34)+48;
      const ctx=sheet.getContext("2d");ctx.fillStyle="#151418";ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.fillStyle="#ecd5b5";ctx.font="bold 17px sans-serif";
      ctx.fillText("NOIR / INTERACTION CLEARANCE · "+(lite?"LITE PORTRAIT":"FULL"),8,26);
      if(base){const img=new Image();img.src=base;await img.decode();ctx.drawImage(img,0,0);}
      const rows=[];
      function setup(pose){const s=start([0,1]),p=s.players[1];Object.assign(p,{light:true,...pose});return {s,p};}
      function choose(s,p,label){const use=action(s,p);if(use?.[0]!==label)throw Error("expected "+label+": "+use?.[0]);use[1]();}
      function render(s,p,item){clock+=80;scene.render(s,p,p.yaw,p.pitch,item);}
      function shot(label,s,p,expected){
        const point=aimPoint(s,p),c=interactionClearance(s,camera);
        const clear=point?c.target(point):null;
        if(expected!=null&&clear!==expected)throw Error(label+" target "+clear+" not "+expected);
        const n=base?5:rows.length,x=8+(n%3)*(width+8),y=45+Math.floor(n/3)*(height+34);
        ctx.fillStyle="#151418";ctx.fillRect(x,y-20,width,height+20);
        ctx.fillStyle="#f0d8b1";ctx.font="bold 13px sans-serif";ctx.fillText(label,x,y-6);
        ctx.drawImage(canvas,x,y,width,height);
        rows.push({label,clear,eye:[camera.position.x,camera.position.y,camera.position.z],
          award:s.found.length+s.taken.length,calls:scene.workload.calls});
      }
      if(!base){
      {
        const {s,p}=setup({x:.606,z:-5.18,yaw:0,pitch:-.25});
        if(!await scene.prepare(s,p))throw Error("hand prep");
        choose(s,p,"Ring desk bell");resolve(s,.16);render(s,p);shot("Bell · over worktop",s,p,true);
      }
      {
        const {s,p}=setup({x:-11,z:3.47,yaw:0,pitch:.17,low:true,motion:"Crouch"});
        render(s,p); // settle the new location before starting a new pickup
        choose(s,p,"Collect record");resolve(s,.30);
        // Several draw ticks settle the crouched camera. Simulation is paused at
        // a fixed pre-award phase; the held item must not appear yet.
        for(let i=0;i<7;i++)render(s,p);
        shot("Crouch · dossier reach",s,p,true);
      }
      {
        const {s,p}=setup({x:-3,z:5,yaw:2.11,pitch:-.38});
        choose(s,p,"Open door");resolve(s,.25);render(s,p);shot("Door · lever contact",s,p,true);
        // Re-use the outstanding pose from the opposite side of the closed
        // leaf: simulate an occluded stale presentation, not a server action.
        Object.assign(p,{x:-5,z:5,yaw:-2.11,pitch:-.38});
        render(s,p);shot("Door · blocked reach",s,p,false);
      }
      {
        const {s,p}=setup({x:-3.24,z:5,yaw:Math.PI/2,pitch:0});
        render(s,p);shot("Door · lamp retracted",s,p,null);
      }
      }
      {
        const {s,p}=setup({x:2.24,z:-.04,yaw:-Math.PI/2,pitch:-.34,battery:12});
        if(base&&!await scene.prepare(s,p))throw Error("hand prep");
        render(s,p);
        choose(s,p,"Take battery");resolve(s,.16);render(s,p);resolve(s,.18);const exam=inspection();
        render(s,p,exam.step(s,p,true,.08,lite));
        for(let i=0;i<7;i++){
          // Move the displayed player near the shelf at a tighter angle, without
          // issuing another Use. The authoritative award is already complete.
          if(i===3)Object.assign(p,{x:3.08,z:-.04,yaw:-Math.PI/2,pitch:-.48});
          resolve(s,.08);render(s,p,exam.step(s,p,true,.08,lite));
        }
        if(s.taken.length!==1)throw Error("lost award");
        shot("Battery · tight carry",s,p,null);
      }
      await window.saveClearance(lite?"lite":"full",sheet.toDataURL("image/png"));
      scene.dispose();return rows;
    },{lite,width,height,base});
    assert.equal(rows.length,base?1:6);assert.deepEqual(errors,[]);
    report.push({quality:lite?"lite":"full",rows,errors});
    await page.close();
  }
  console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
