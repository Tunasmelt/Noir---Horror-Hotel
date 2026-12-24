import {test,expect} from "@playwright/test";
test("capture production lobby and AI gameplay for release review",async({page},info)=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/?quality=lite");
  await expect(page.getByRole("heading",{name:"NOIR"})).toBeVisible();
  await page.evaluate(async()=>{const img=new Image();img.src="/hall.jpg";await img.decode();});
  await page.screenshot({path:info.outputPath("lobby.png"),fullPage:true});
  await page.getByRole("button",{name:/Play with bots/}).click();
  await page.getByLabel("Bot match role").selectOption("investigator");
  await page.getByRole("button",{name:"Start bot match"}).click();
  await expect(page.locator(".game aside strong")).toBeVisible();
  await page.screenshot({path:info.outputPath("investigator.png")});
});
