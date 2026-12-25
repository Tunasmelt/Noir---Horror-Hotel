import {test,expect} from "@playwright/test";

test("public lobby opens a bot match with no sign-in",async({page})=>{
  await page.goto("/");
  await expect(page.getByLabel("Access key")).toHaveCount(0);
  await page.getByText("Play with bots").click();
  await page.getByText("Start bot match").click();
  await expect(page.locator('canvas[aria-label="Hollow Hotel"]')).toBeVisible();
  await expect(page.getByText(/Detective.*Gallery corridor/)).toBeVisible();
});

test("anonymous players create rooms and join by link or manual code",async({page,browser})=>{
  await page.goto("/");
  await page.getByText("Create private room").click();
  await expect(page.getByText(/1\/6 players/)).toBeVisible();
  const code=await page.locator("h2").innerText();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  const link=page.url();
  expect(new URL(link).hash).toBe("#"+code);
  const friends=[];
  try {
    for(const manual of [false,true]){
      const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:393,height:820}});
      friends.push(p);
      await p.goto(manual ? new URL("/",link).href : link);
      if(manual) await p.getByLabel("Room code").fill(code.toLowerCase());
      await expect(p.getByLabel("Room code")).toHaveValue(code);
      await p.getByText("Join room").click();
      await expect(p.getByText(/Waiting for host/)).toBeVisible();
      await expect(p.locator("h2")).toHaveText(code);
      expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await expect(page.getByText(/3\/6 players/)).toBeVisible();
  } finally {for(const p of friends) await p.close();}
});

test("operator login stays separate from the game and controls real rooms",async({page,browser})=>{
  await page.goto("/admin");
  await page.getByLabel("Administrator password").fill("incorrect");
  await page.getByRole("button",{name:"Sign in"}).click();
  await expect(page.getByRole("status")).toContainText("Access denied");
  await page.getByLabel("Administrator password").fill("synthetic-operator-test-only-9876543210987654");
  await page.getByRole("button",{name:"Sign in"}).click();
  await expect(page.getByRole("heading",{name:"NOIR Administration"})).toBeVisible();
  const guest=await browser.newContext({ignoreHTTPSErrors:true});
  try{
    const p=await guest.newPage();await p.goto(new URL("/",page.url()).href);
    await p.getByText("Create private room").click();await expect(p.getByText(/1\/6 players/)).toBeVisible();
    await page.getByRole("button",{name:"Refresh"}).click();
    const code=new URL(p.url()).hash.slice(1);
    await expect(page.getByText(code,{exact:true})).toBeVisible();
    page.once("dialog",d=>d.accept());
    await page.getByRole("button",{name:"Close room"}).click();
    await expect(p.getByRole("alert")).toContainText("Room closed by the host operator");
    await page.getByRole("button",{name:"Sign out"}).click();
    await expect(page.getByLabel("Administrator password")).toBeVisible();
  }finally{await guest.close();}
});
