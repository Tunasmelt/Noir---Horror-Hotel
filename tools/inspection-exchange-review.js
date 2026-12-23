// Controlled actual hand/prop render. A neutral shelf, real shared award,
// private exchange, lamp switch during hold, and normal or sprint release.
import { chromium } from "playwright";
import { mkdir,writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir=process.env.FRAMES||"previews/inspection-exchange";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:960,height:720}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if(e.type()==="error"&&/shader|WebGL/i.test(e.text()))errors.push(e.text());});
  await page.goto((process.env.NOIR_URL||"http://localhost:3000")+"/?quality=lite");
  await page.exposeFunction("saveExchange",(name,data)=>writeFile(dir+"/"+name+".png",Buffer.from(data.split(",")[1],"base64")));
  const rows=await page.evaluate(async()=>{
    const T=await import("/node_modules/three/build/three.module.js");
    const {hands}=await import("/src/engine/hands.js");
    const {dossier}=await import("/src/engine/evidence.js");
    const {insert}=await import("/src/engine/inserts.js");
    const {prop}=await import("/src/engine/props.js");
    const {start,action,resolve}=await import("/shared/match.js");
    const {lamp,lit}=await import("/shared/battery.js");
    const {inspection}=await import("/src/engine/inspection.js");
    const {pickupPresentation}=await import("/src/engine/pickupPresentation.js");
    const {setContact}=await import("/src/engine/grip.js");
    const report=[];
    for(const lite of [false,true])for(const cell of [false,true]){
      const interrupted=lite!==cell;
      const width=lite?216:320,height=lite?420:200;
      const renderer=new T.WebGLRenderer({antialias:!lite,preserveDrawingBuffer:true});
      renderer.setSize(width,height,false);
      const world=new T.Scene();world.background=new T.Color(0x252123);
      const camera=new T.PerspectiveCamera(75,width/height,.04,20);
      camera.position.set(0,1.62,0);camera.rotation.x=-.16;camera.updateMatrixWorld(true);
      world.add(new T.HemisphereLight(0xffead1,0x40333b,1.5));
      const light=new T.DirectionalLight(0xffd49e,2.2);light.position.set(-2,4,1);world.add(light);
      const k={lit:c=>new T.MeshStandardMaterial({color:c}),paint:(paint,w,h)=>{
        const c=document.createElement("canvas");c.width=w;c.height=h;paint(c.getContext("2d"),w,h);
        const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;}};
      const model=cell?prop("cell",lite):dossier(k,1);insert(k,model,cell?undefined:1);model.name="Exchange item";
      const origin=cell?.108:.28,target={x:0,y:1.30,z:-1.16};
      model.position.set(0,target.y-origin,target.z);world.add(model);
      const shelf=new T.Mesh(new T.BoxGeometry(2.8,.13,.56),new T.MeshStandardMaterial({color:0x61462c,roughness:.77}));shelf.position.set(0,model.position.y-.075,-1.27);world.add(shelf);
      const wall=new T.Mesh(new T.BoxGeometry(5,3,.1),new T.MeshStandardMaterial({color:0x62564c}));wall.position.set(0,1.5,-1.85);world.add(wall);
      let heldVisible=false,lampMode=true,lampY=0;
      const render=renderer.render.bind(renderer);
      renderer.render=(scene,view)=>{if(scene!==world){const torch=scene.getObjectByName("View lamp");lampMode=!!torch.parent.visible;lampY=torch.parent.position.y;heldVisible=!!scene.getObjectByName("Exchange item")?.visible;}render(scene,view);};
      const draw=hands(renderer,e=>{throw e;},lite),s=start([0,1]),p=s.players[1];
      Object.assign(p,cell?{x:2.24,z:-.04,yaw:-Math.PI/2,battery:12,light:false}:{x:-11,z:3.47,yaw:0,light:true});
      if(!await draw.ready(p.role))throw Error("hand prep");
      const present=pickupPresentation(),exam=inspection();const use=action(s,p);
      if(use?.[0]!== (cell?"Take battery":"Collect record"))throw Error("pickup");use[1]();
      const sheet=document.createElement("canvas");sheet.width=4*width+40;sheet.height=2*(height+34)+49;
      const ctx=sheet.getContext("2d");ctx.fillStyle="#171519";ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.font="bold 17px sans-serif";ctx.fillStyle="#eed3ad";ctx.fillText("NOIR / "+(cell?"BATTERY":"DOSSIER")+" · "+(lite?"LITE PORTRAIT":"FULL")+" · "+(interrupted?"SPRINT INTERRUPTION":"NORMAL RELEASE"),8,26);
      const labels=["Free-hand reach","Single award","Lamp lowers","Support enters","Two-hand inspection",interrupted?"Sprint · support retreats":"Release · support retreats","Lamp returns","Restored switch state"];
      let shot=0,clock=0,releaseAt=Infinity,activeFrames=0,supportFrames=0,returnFrames=0;
      const initialLight=lit(p);let switched=false,previousMode=true,switchCount=0;
      for(let i=0;i<100;i++){
        const dt=.04;clock+=dt;const down=i<releaseAt;
        if(i===releaseAt&&interrupted)p.motion="Sprint";
        resolve(s,dt);
        const item=exam.step(s,p,down,dt,false);
        if(item){item.spin=.30*Math.sin(clock*2);item.tip=.08;}
        const v=present(s,p,item,dt,down),phase=v.phase??0;
        const award=cell?s.taken.length===1:s.found.length===1;model.visible=!award;
        const pose={pickupKey:v.key,pickupCut:v.cut,pickupHardReset:v.hard,pickupFirstAward:v.firstAward,inspection:v.inspection,reduced:false,
          light:{on:lit(p),raised:lit(p)?1:0,press:0,x:0,y:0},run:p.motion==="Sprint"?.75:0,sway:0,bob:0,brake:0,arc:0,cover:0,tuck:0,brace:0,land:0,help:{returning:0}};
        setContact(v.player,pose,camera,v.key?target:undefined,v.key?model:null);
        heldVisible=false;renderer.render(world,camera);draw(v.player,clock,dt,false,pose);
        if(model.visible&&heldVisible)throw Error("duplicate item");
        if(heldVisible&&!award)throw Error("unawarded item");
        if(lampMode!==previousMode){switchCount++;previousMode=lampMode;}
        if(v.inspection?.active)activeFrames++;
        if(!lampMode&&v.inspection?.active)supportFrames++;
        if(!down&&lampMode)returnFrames++;
        if(shot===4&&!switched&&supportFrames>=5){lamp(p,!initialLight,0);switched=true;}
        const sample=(shot===0&&phase>.17&&!award)||(shot===1&&v.firstAward&&heldVisible)||
          (shot===2&&v.inspection?.active&&lampMode&&lampY<-.37)||
          (shot===3&&v.inspection?.active&&!lampMode&&supportFrames===3)||
          (shot===4&&v.inspection?.active&&!lampMode&&supportFrames>=6&&v.inspection.mix>.95&&heldVisible)||
          (shot===5&&!down&&!lampMode)||(shot===6&&!down&&lampMode&&returnFrames===3)||
          (shot===7&&!down&&lampMode&&returnFrames>=6&&!heldVisible&&!v.key);
        if(!sample)continue;
        const x=8+(shot%4)*(width+8),y=44+Math.floor(shot/4)*(height+34);
        ctx.font="bold 12px sans-serif";ctx.fillStyle="#f0d8ae";ctx.fillText(labels[shot],x,y-5);ctx.drawImage(renderer.domElement,x,y,width,height);
        report.push({quality:lite?"lite":"full",item:cell?"cell":"record",interrupted,label:labels[shot],award,source:model.visible,held:heldVisible,lampMode,light:lit(p),phase,clock});
        if(shot===4)releaseAt=i+3;
        shot++;if(shot===8)break;
      }
      if(shot!==8||switchCount!==2||lit(p)===initialLight)throw Error("incomplete exchange "+lite+" "+cell+" "+shot+" switches="+switchCount);
      if((cell?s.taken:s.found).length!==1)throw Error("award count");
      await window.saveExchange((lite?"lite":"full")+"-"+(cell?"battery":"record"),sheet.toDataURL("image/png"));
      draw.dispose();renderer.dispose();
    }
    return report;
  });
  assert.equal(rows.length,32);assert.deepEqual(errors,[]);console.log(JSON.stringify({frames:rows.length,rows,errors},null,2));
}finally{await browser.close();}
