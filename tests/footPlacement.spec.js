import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

async function capture(page,name) {
  await page.evaluate(async()=>{for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);});
  const png=await page.screenshot();
  if(process.env.FOOT_FRAMES){
    await mkdir(process.env.FOOT_FRAMES,{recursive:true});
    await writeFile(process.env.FOOT_FRAMES+"/"+name+".png",png);
  }
  return png;
}
function difference(a,b){
  const x=PNG.sync.read(a),y=PNG.sync.read(b);
  let sum=0,n=0;
  for(let j=Math.floor(x.height*.40);j<x.height*.78;j+=4)
    for(let i=Math.floor(x.width*.28);i<x.width*.72;i+=4)
      for(let c=0;c<3;c++){const k=4*(j*x.width+i)+c;sum+=Math.abs(x.data[k]-y.data[k]);n++;}
  return sum/n;
}
async function energy(page) {
  return Number(await page.getByRole("meter",{name:"Stamina"}).getAttribute("aria-valuenow"));
}
async function look(page,dy) {
  const {width,height}=page.viewportSize();
  const x=Math.round(width*.54),y=Math.round(height*.50);
  await page.mouse.move(x,y);
  await page.mouse.down();
  try {await page.mouse.move(x,y+dy,{steps:3});}
  finally {await page.mouse.up();}
}

for(const quality of ["lite","full"]){
  test("visible foot placement, sprint, crouch and body re-entry in "+quality,async({page})=>{
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto("/?quality="+quality);
    await page.getByText("Solo practice").click();
    await expect(page.locator("aside")).toContainText("Reception");
    await page.getByLabel("Practice location").selectOption({label:"Body practice"});
    const body=page.locator("canvas[data-body]");
    await expect(body).toHaveAttribute("data-body","Detective");
    if(!(await page.locator("aside").textContent()).includes("Light on"))await page.keyboard.press("f");
    await expect(page.locator("aside")).toContainText("Light on");
    const rest=await capture(page,quality+"-standing");
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    let sprint;
    try{
      await expect.poll(()=>energy(page)).toBeLessThan(94);
      sprint=await capture(page,quality+"-sprint");
    }finally{
      await page.keyboard.up("w");await page.keyboard.up("Shift");
    }
    expect(difference(rest,sprint)).toBeGreaterThan(3);
    await expect.poll(()=>energy(page)).toBe(100);
    await page.getByLabel("Practice location").selectOption({label:"Body practice"});
    await page.keyboard.down("c");await page.keyboard.down("w");
    let low;
    try{low=await capture(page,quality+"-crouch");}
    finally{await page.keyboard.up("w");await page.keyboard.up("c");}
    expect(difference(rest,low)).toBeGreaterThan(3);
    await expect.poll(()=>energy(page)).toBe(100);
    // A view-only interruption must hide the cropped body and re-enter at
    // the current pose. At a 400 px viewport two upward drags exceed 0.9 rad.
    await look(page,-170);await look(page,-170);
    await expect(body).toHaveCount(0);
    await page.keyboard.down("ArrowRight");
    try{await page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);});}
    finally{await page.keyboard.up("ArrowRight");}
    await look(page,170);await look(page,170);
    await expect(body).toHaveAttribute("data-body","Detective");
    await capture(page,quality+"-reentry");
    if(quality==="lite"){
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.setViewportSize({width:393,height:820});
      await page.getByLabel("Practice location").selectOption({label:"Body practice"});
      await expect(body).toHaveAttribute("data-body","Detective");
      await page.keyboard.down("c");await page.keyboard.down("w");
      try{await capture(page,"portrait-reduced");}
      finally{await page.keyboard.up("w");await page.keyboard.up("c");}
      await expect.poll(()=>energy(page)).toBe(100);
    }
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByText("Leave",{exact:true}).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
