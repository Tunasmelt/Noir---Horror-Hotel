// Controlled first-person render of the actual hand and item models. Neutral
// shelf, match-owned award, no gameplay FPS claim. Run against the dev server.
import { chromium } from "playwright";
import { mkdir,writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir=process.env.FRAMES||"previews/pickup";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:960,height:720}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if(e.type()==="error"&&/shader|WebGL/i.test(e.text()))errors.push(e.text());});
  await page.goto((process.env.NOIR_URL||"http://localhost:3000")+"/?quality=lite");
  await page.exposeFunction("savePickup",async(name,data)=>
    writeFile(dir+"/"+name+".png",Buffer.from(data.split(",")[1],"base64")));
  const rows=await page.evaluate(async()=>{
    const T=await import("/node_modules/three/build/three.module.js");
    const {hands}=await import("/src/engine/hands.js");
    const {dossier}=await import("/src/engine/evidence.js");
    const {insert}=await import("/src/engine/inserts.js");
    const {prop}=await import("/src/engine/props.js");
    const {start,action,resolve}=await import("/shared/match.js");
    const {inspection}=await import("/src/engine/inspection.js");
    const {pickupPresentation}=await import("/src/engine/pickupPresentation.js");
    const {setContact}=await import("/src/engine/grip.js");
    const rows=[];
    for(const lite of [false,true]) for(const cell of [false,true]){
      const width=lite?240:320,height=lite?500:200;
      const renderer=new T.WebGLRenderer({antialias:!lite,preserveDrawingBuffer:true});
      renderer.setSize(width,height,false);
      const world=new T.Scene();world.background=new T.Color(0x252123);
      const camera=new T.PerspectiveCamera(75,width/height,.04,20);
      camera.position.set(0,1.62,0);camera.rotation.x=-.16;
      world.add(new T.HemisphereLight(0xffead1,0x40333b,1.5));
      const light=new T.DirectionalLight(0xffd49e,2.2);light.position.set(-2,4,1);world.add(light);
      const k={lit:c=>new T.MeshStandardMaterial({color:c}),
        paint:(paint,w,h)=>{const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;paint(canvas.getContext("2d"),w,h);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;}};
      const model=cell?prop("cell",lite):dossier(k,1);
      insert(k,model,cell?undefined:1);
      model.name="Review pickup";
      const origin=cell?.108:.28;
      model.position.set(0,1.30-origin,-1.16);
      const target={x:0,y:1.30,z:-1.16};
      world.add(model);
      const shelf=new T.Mesh(new T.BoxGeometry(2.8,.13,.56),
        new T.MeshStandardMaterial({color:0x61462c,roughness:.77}));
      shelf.position.set(0,model.position.y-.075,-1.27);world.add(shelf);
      const wall=new T.Mesh(new T.BoxGeometry(5,3,.1),
        new T.MeshStandardMaterial({color:0x62564c}));
      wall.position.set(0,1.5,-1.85);world.add(wall);
      let heldVisible=false;
      const render=renderer.render.bind(renderer);
      renderer.render=(scene,view)=>{
        if(scene!==world)heldVisible=!!scene.getObjectByName("Review pickup")?.visible;
        render(scene,view);
      };
      const draw=hands(renderer,e=>{throw e;},lite);
      const s=start([0,1]),p=s.players[1];
      Object.assign(p,cell?{x:2.24,z:-.04,yaw:-Math.PI/2,battery:12}
        :{x:-11,z:3.47,yaw:0});
      if(!(await draw.ready(p.role)))throw Error("hand prep");
      const present=pickupPresentation(),exam=inspection();
      const use=action(s,p);if(use?.[0]!== (cell?"Take battery":"Collect record"))throw Error("pickup");
      use[1]();
      const sheet=document.createElement("canvas");
      sheet.width=width*3+32;sheet.height=(height+32)*2+60;
      const ctx=sheet.getContext("2d");
      ctx.fillStyle="#171719";ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.fillStyle="#efd2aa";ctx.font="bold 17px sans-serif";
      ctx.fillText("NOIR / "+(cell?"BATTERY":"EVIDENCE")+" · "+(lite?"LITE PORTRAIT":"FULL"),10,27);
      let n=0,clock=0,shot=0,held=false,award=false;
      const labels=["Reach","Award","Lift","Inspect","Stow","Return"];
      for(let i=0;i<65;i++){
        const dt=.04;
        // On the first record show a delayed confirmation packet.
        let ticks=dt;
        if(!cell&&i===5)ticks=.26;
        resolve(s,ticks);clock+=dt;
        const active=clock<1.12;
        const item=exam.step(s,p,active,dt,lite);
        if(item){item.spin=active?.24:0;item.tip=active?.08:0;}
        const v=present(s,p,item,dt);
        const phase=v.phase??0;
        const atAward=cell?s.taken.length>0:s.found.length>0;
        model.visible=!atAward;
        award||=atAward;
        // Once awarded, turn the world camera while the hand retains contact.
        if(phase>.56&&phase<.9) camera.rotation.y+=.035;
        const sample=(shot===0&&phase>.19&&!atAward)||
          (shot===1&&v.firstAward)||(shot===2&&phase>=.54)||
          (shot===3&&phase>=.71&&v.inspection?.mix>.75)||
          (shot===4&&phase>=.75&&phase<.92)||
          (shot===5&&award&&!v.key);
        if(!sample) continue;
        camera.updateMatrixWorld(true);
        const pose={pickupKey:v.key,pickupCut:v.cut,inspection:v.inspection,reduced:lite,
          light:{on:true,raised:.7,press:0,x:0,y:0},run:0,sway:0,bob:0,brake:0,arc:0,cover:0,tuck:0,brace:0,land:0,help:{returning:0}};
        setContact(v.player,pose,camera,v.key?target:undefined,v.key?model:null);
        heldVisible=false;
        renderer.render(world,camera);draw(v.player,clock,dt,false,pose);
        if(model.visible&&heldVisible)throw Error("duplicate source and held object");
        if(shot>=1&&shot<=4&&!heldVisible)throw Error("missing held copy "+shot);
        if(shot===0||shot===5){if(heldVisible)throw Error("stale held copy");}
        const col=shot%3,row=Math.floor(shot/3);
        const x=8+col*(width+8),y=45+row*(height+32);
        ctx.fillStyle="#f4d8b0";ctx.font="bold 13px sans-serif";ctx.fillText(labels[shot],x+2,y-6);
        ctx.drawImage(renderer.domElement,x,y,width,height);
        rows.push({quality:lite?"lite":"full",type:cell?"battery":"record",phase:labels[shot],source:model.visible,held:heldVisible});
        shot++;
        if(shot===6)break;
      }
      if(shot!==6)throw Error("incomplete review "+lite+" "+cell+" "+shot);
      await window.savePickup((lite?"lite":"full")+"-"+(cell?"battery":"record"),sheet.toDataURL("image/png"));
      draw.dispose();renderer.dispose();
    }
    return rows;
  });
  assert.equal(rows.length,24);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({frames:rows.length,errors,rows},null,2));
}finally{await browser.close();}
