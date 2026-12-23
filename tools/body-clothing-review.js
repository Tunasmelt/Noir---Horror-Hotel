// Offline controlled body inspection. Run against the development server.
// This is a camera-height rig study, not a hotel or performance benchmark.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.env.FRAMES || "previews/clothing";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:960,height:720}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",e=>{if(e.type()==="error"&&/shader|WebGL/i.test(e.text()))errors.push(e.text());});
  await page.goto((process.env.NOIR_URL||"http://localhost:3000")+"/?quality=lite");
  await page.exposeFunction("saveClothing",async(name,data)=>
    writeFile(out+"/"+name+".png",Buffer.from(data.split(",")[1],"base64")));
  const rows=await page.evaluate(async()=>{
    const T=await import("/node_modules/three/build/three.module.js");
    const {actor}=await import("/src/engine/actors.js");
    const {cropBody,positionBody}=await import("/src/engine/body.js");
    const {disposeScene}=await import("/src/engine/dispose.js");
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(300,210,false);
    renderer.setClearColor(0x35383d);
    const world=new T.Scene();
    const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshStandardMaterial({color:0x62564a,roughness:.89}));
    floor.rotation.x=-Math.PI/2;world.add(floor);
    world.add(new T.HemisphereLight(0xffeee0,0x534139,1.6));
    const lamp=new T.DirectionalLight(0xffe1b4,2.1);
    lamp.position.set(-2,4,1);world.add(lamp);
    const camera=new T.PerspectiveCamera(75,300/210,.04,20);
    camera.rotation.order="YXZ";camera.rotation.x=-1.49;
    const roles=["Detective","Journalist","Medic","Hacker","Insider","Silencer"];
    const rows=[];
    for(const quality of ["full","lite"]){
      const sheet=document.createElement("canvas");
      sheet.width=942;sheet.height=6*244+52;
      const ctx=sheet.getContext("2d");
      ctx.fillStyle="#161719";ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.fillStyle="#f0d1a1";ctx.font="bold 20px sans-serif";
      ctx.fillText("NOIR · PRIVATE BODY STUDY / "+quality.toUpperCase(),14,29);
      for(let r=0;r<roles.length;r++){
        const role=roles[r],a=await actor(role,quality==="lite");
        cropBody(a.scene);world.add(a.scene);
        const p={id:r+1,role,x:0,z:0,direction:Math.PI,energy:100,light:true};
        ctx.fillStyle="#e7c797";ctx.font="bold 15px sans-serif";
        ctx.fillText(role,14,70+r*244);
        for(const [j,mode] of ["Idle","Sprint","Crouch"].entries()){
          Object.assign(p,{motion:mode,low:mode==="Crouch",boost:mode==="Sprint"?1:0,stride:0});
          for(let i=0;i<30;i++){
            p.stride=mode==="Sprint"?i*.041:0;
            positionBody(a,p,0,1/60,false,undefined,undefined,i===0);
          }
          camera.position.set(0,p.low?1:1.62,0);
          camera.fov=mode==="Sprint"?79:75;camera.updateProjectionMatrix();
          renderer.render(world,camera);
          ctx.drawImage(renderer.domElement,12+j*310,77+r*244);
          ctx.font="12px sans-serif";ctx.fillStyle="#f5e5ca";
          ctx.fillText(mode==="Idle"?"Standing":mode,21+j*310,94+r*244);
          rows.push({role,quality,mode});
        }
        world.remove(a.scene);disposeScene(a.scene);
      }
      await window.saveClothing("clothing-"+quality,sheet.toDataURL("image/png"));
    }
    renderer.dispose();
    return rows;
  });
  assert.equal(rows.length,36);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({frames:rows.length,errors,rows},null,2));
}finally{await browser.close();}
