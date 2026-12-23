// Compare identical camera paths at locked resolution. Read back after every frame.
import {chromium} from 'playwright';
import {writeFile,mkdir} from 'node:fs/promises';
const dir=process.env.FRAMES||'reports/room-cost';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:640,height:400},reducedMotion:'reduce'});
  page.on('pageerror',e=>console.error(e));
  await page.goto((process.env.NOIR_URL||'http://localhost:3000')+'/?quality=lite');
  const rows=await page.evaluate(async()=>{
    const {createScene}=await import('/src/engine/scene.js');
    const {start}=await import('/shared/match.js');
    const {views}=await import('/src/views.js');
    const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2');
    const time=performance.now.bind(performance);
    let stamp=10000;
    performance.now=()=>stamp;
    const v=createScene(canvas,false,e=>{throw e},undefined,true,true);
    const s=start([0,1]),p=s.players[1]; s.players=[p];s.time=890;s.nextFault=-1;
    if(!await v.prepare(s,p))throw Error("prepare");
    const out=[],pixel=new Uint8Array(4);
    for(const name of ['Reception','Kitchen','Basement','Rooftop','Courtyard','Reception']){
      const [,x,z,yaw,pitch]=views.find(r=>r[0]===name);
      Object.assign(p,{x,z,yaw,pitch,light:false});
      const samples=[];
      for(let i=0;i<12;i++){
        stamp+=40;
        const t=time();v.render(s,p,yaw,pitch);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(i>=4)samples.push(time()-t);
        if(i===11){
          if(canvas.width!==640||gl.isContextLost())throw Error("display");
          samples.sort((a,b)=>a-b);
          out.push({name,calls:v.workload.calls,triangles:v.workload.triangles,medianMs:+((samples[3]+samples[4])/2).toFixed(1),image:canvas.toDataURL()});
        }
        await new Promise(requestAnimationFrame);
      }
    }
    v.dispose();return out;
  });
  for(const [i,row] of rows.entries()){
    await writeFile(dir+'/'+i+'.png',Buffer.from(row.image.split(',')[1],'base64'));
    delete row.image;
  }
  await writeFile(dir+'/cost.json',JSON.stringify(rows,null,2));
  console.table(rows);
}finally{await browser.close()}
