import {test,expect} from "@playwright/test";
test.use({viewport:{width:393,height:820},isMobile:true,hasTouch:true});
test("settings persist, remap, reset and fit a phone",async({page})=>{
  await page.goto("/");
  const open=()=>page.getByRole("button",{name:"Settings",exact:true}).tap();
  await open();
  const dialog=page.getByRole("dialog",{name:"Game settings"});
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
  await page.getByLabel("Chase music").fill("19");
  await page.getByLabel("Reduce motion & flashes").check();
  await page.getByLabel("Use key").selectOption("KeyG");
  await page.reload();await open();
  await expect(page.getByLabel("Chase music")).toHaveValue("19");
  await expect(page.getByLabel("Use key")).toHaveValue("KeyG");
  await expect(page.getByLabel("Reduce motion & flashes")).toBeChecked();
  await page.getByText("Reset these settings").tap();
  await expect(page.getByLabel("Chase music")).toHaveValue("100");
  await expect(page.getByLabel("Use key")).toHaveValue("KeyE");
  await page.getByText("Done",{exact:true}).tap();
  await expect(dialog).toHaveCount(0);
});
test("live mixer and resolution update, audio loads locally and close restores play",async({page})=>{
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.decoded=[];
    const decode=AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData=async function(...args){
      const buf=await decode.apply(this,args);window.decoded.push(buf.duration);return buf;
    };
  });
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").tap();
  await expect(page.locator("aside")).toContainText("Reception");
  await expect.poll(()=>page.evaluate(()=>window.decoded.length)).toBe(3);
  await page.getByLabel("Settings",{exact:true}).tap();
  await page.getByLabel("Adaptive resolution").uncheck();
  await page.getByLabel("Render resolution").fill("75");
  await page.getByLabel("Master volume").fill("40");
  await page.getByText("Test desk bell").tap();
  await page.getByLabel("Mute all audio").check();
  await page.getByText("Done",{exact:true}).tap();
  await expect(page.getByLabel("Game audio")).toHaveAttribute("aria-pressed","false");
  await expect(page.locator("canvas")).toHaveAttribute("width","294");
  await page.getByLabel("Game audio").tap();
  await page.keyboard.press("m");await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByText("Leave",{exact:true}).tap();
  expect(errors).toEqual([]);
});

test("desktop starts in Fast and remembers a deliberate Full choice",async({browser})=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  try {
    await page.goto("/");
    const graphics=page.getByLabel("Graphics",{exact:true});
    await expect(graphics).toHaveValue("fast");
    await graphics.selectOption("full");
    await page.reload();
    await expect(graphics).toHaveValue("full");
    await graphics.selectOption("fast");
    await page.reload();
    await expect(graphics).toHaveValue("fast");
    await page.goto("/?quality=lite");
    await expect(graphics).toHaveValue("lite");
  } finally { await page.close(); }
});
