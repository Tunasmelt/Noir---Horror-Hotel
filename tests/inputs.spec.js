import {test,expect} from "@playwright/test";
test.use({viewport:{width:393,height:820},isMobile:true,hasTouch:true});
test("touch swap, graphics cap and controller operate in practice",async({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.pad={mapping:"standard",connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
    Object.defineProperty(navigator,"getGamepads",{value:()=>[window.pad]});
  });
  await page.goto("/?quality=lite");
  await page.getByRole("button",{name:"Settings",exact:true}).tap();
  await page.getByLabel("Touch slot 1",{exact:true}).selectOption("KeyE");
  await expect(page.getByLabel("Touch slot 6")).toHaveValue("KeyA");
  await page.getByLabel("Frame limit").selectOption("30");
  await page.getByLabel("Button height").fill("125");
  await page.reload();
  await page.getByText("Solo practice").tap();
  await expect(page.locator(".pad button").first()).toContainText(/use/i);
  await page.getByLabel("Practice location").selectOption({label:"Evidence practice"});
  await expect(page.locator("footer")).toContainText("Hold to inspect");
  await page.evaluate(()=>window.pad.buttons[0].pressed=true);
  await expect(page.locator(".inspectHint")).toBeVisible();
  await page.evaluate(()=>window.pad.connected=false);
  await expect(page.locator(".inspectHint")).toHaveCount(0);
  await page.getByLabel("Settings",{exact:true}).tap();
  await expect(page.getByLabel("Frame limit")).toHaveValue("30");
  expect(errors).toEqual([]);
});
