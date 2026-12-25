import { test,expect } from "@playwright/test";

test("Fast renders the hotel and hands, changes floors, rotates and releases the canvas",async({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text());});
  await page.goto("/?quality=fast&stats=1");
  await page.getByLabel("Record local performance").check();
  await page.getByText("Solo practice").click();
  const canvas=page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-rig",/./);
  await expect(canvas).toHaveAttribute("width","400");
  await page.keyboard.press("f");
  await expect(page.locator("aside")).toContainText("Light on");
  for(const label of ["Kitchen passage","Basement","North catwalk","Courtyard"]){
    await page.getByLabel("Practice location").selectOption({label});
    await expect(page.locator("aside small:first-child")).toContainText(
      {"Kitchen passage":"Kitchen","North catwalk":"Rooftop"}[label]||label);
  }
  await page.setViewportSize({width:393,height:820});
  await expect(canvas).toHaveAttribute("height","400");
  await expect(page.getByTestId("frame-stats")).toContainText("fps");
  await page.getByText("Leave",{exact:true}).click();
  await expect(canvas).toHaveCount(0);
  await page.getByText("View performance report").click();
  await expect(page.getByRole("dialog")).toContainText("Fast");
  expect(errors).toEqual([]);
});
