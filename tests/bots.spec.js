import {test,expect} from "@playwright/test";
test("bot match config opens a real local match and keeps training controls hidden",async({page})=>{
  await page.goto("/?quality=lite");
  await page.getByRole("button",{name:/Play with bots/}).click();
  await page.getByLabel("Bot match role").selectOption("investigator");
  await page.getByLabel("Bot count").selectOption("1");
  await page.getByLabel("Bot difficulty").selectOption("easy");
  await page.getByRole("button",{name:"Start bot match"}).click();
  await expect(page.locator('canvas[aria-label="Hollow Hotel"]')).toBeVisible();
  await expect(page.getByText(/Detective.*Gallery corridor/)).toBeVisible();
  await expect(page.getByLabel("Practice location")).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Blackout"})).toHaveCount(0);
  await expect(page.getByRole("dialog",{name:"Bot match result"})).toBeVisible({timeout:90000});
  await expect(page.getByRole("heading",{name:"The Silencer wins"})).toBeVisible();
  await page.getByRole("button",{name:"Play again"}).click();
  await expect(page.locator('canvas[aria-label="Hollow Hotel"]')).toBeVisible();
  await expect(page.getByRole("dialog",{name:"Bot match result"})).toHaveCount(0);
  await page.getByRole("button",{name:"Leave",exact:true}).click();
  await expect(page.getByRole("button",{name:/Play with bots/})).toBeVisible();
});

test("host fills empty multiplayer seats and guests see the synchronized setting",async({page,browser})=>{
  await page.goto("/?quality=lite");
  await page.getByRole("button",{name:/Create private room/}).click();
  const fill=page.getByLabel("Fill empty seats with bots");
  await expect(fill).not.toBeChecked();
  await expect(page.getByRole("button",{name:"Start round"})).toBeDisabled();
  await fill.click();
  await expect(fill).toBeChecked();
  await expect(page.getByText(/1 human \+ 5 AI/)).toBeVisible();
  await page.getByLabel("Multiplayer bot difficulty").selectOption("easy");
  const code=new URL(page.url()).hash.slice(1);
  const guest=await browser.newPage({viewport:{width:393,height:820}});
  try {
    await guest.goto("/?quality=lite#"+code);
    await guest.getByRole("button",{name:"Join room"}).click();
    await expect(guest.getByText(/2 humans \+ 4 AI · easy/)).toBeVisible();
    await expect(guest.getByLabel("Fill empty seats with bots")).toHaveCount(0);
    await expect(page.getByText(/2 humans \+ 4 AI/)).toBeVisible();
    await page.getByRole("button",{name:"Start round"}).click();
    for(const p of [page,guest]){
      await expect(p.locator('canvas[aria-label="Hollow Hotel"]')).toBeVisible();
      await expect(p.getByText(/\/.* · 4 AI/)).toBeVisible();
    }
    await guest.getByRole("button",{name:"Leave",exact:true}).click();
    await expect(page.getByLabel("Round debrief")).toContainText("Mixed match debrief");
    await expect(page.getByText(/1 human \+ 5 AI/)).toBeVisible();
  } finally {await guest.close();}
});
