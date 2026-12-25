import {test,expect} from "@playwright/test";
const key="synthetic-browser-test-only-1234567890123456";
async function login(page,value=key){
  await page.getByLabel("Access key").fill(value);
  await page.getByRole("button",{name:"Enter the hotel"}).click();
}
test("HTTPS gate signs in two isolated browsers, preserves the invite and signs out",async({page,browser})=>{
  await page.goto("/");
  await login(page,"incorrect");
  await expect(page.getByRole("status")).toContainText("Access denied");
  await login(page);
  await expect(page.getByText("Create private room")).toBeVisible();
  const cookie=(await page.context().cookies()).find(c=>c.name==="__Host-noir");
  expect(cookie.httpOnly).toBe(true);expect(cookie.secure).toBe(true);
  await page.getByText("Create private room").click();
  await expect(page.getByText(/1\/6 players/)).toBeVisible();
  const invite=page.url(),code=new URL(invite).hash.slice(1);
  const guest=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:393,height:820}});
  try{
    const p=await guest.newPage();await p.goto(invite);await login(p);
    await expect(p.getByLabel("Room code")).toHaveValue(code);
    await p.getByText("Join room").click();
    await expect(page.getByText(/2\/6 players/)).toBeVisible();
    await p.getByRole("button",{name:"Leave room"}).click();
    await expect(page.getByText(/1\/6 players/)).toBeVisible();
    await p.getByRole("button",{name:"Sign out"}).click();
    await expect(p.getByLabel("Access key")).toBeVisible();
    expect((await guest.cookies()).some(c=>c.name==="__Host-noir")).toBe(false);
  }finally{await guest.close();}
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
    const p=await guest.newPage();await p.goto(new URL("/",page.url()).href);await login(p);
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

test("friends enter from a guest link or pass without the host key",async({page,browser})=>{
  await page.goto("/");
  await login(page);
  await page.getByText("Create private room").click();
  await page.getByRole("button",{name:"Create guest link"}).click();
  const link=await page.getByLabel("Invite link").inputValue();
  expect(link).not.toContain(key);
  const [code,pass]=new URL(link).hash.slice(1).split(".");
  expect(pass).toMatch(/^[A-Z2-9]{12}$/);
  const friends=[];
  try {
    for(const manual of [false,true]){
      const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:393,height:820}});
      friends.push(p);
      await p.goto(manual ? new URL("/",link).href : link);
      expect(p.url()).not.toContain(pass);
      if(manual) await login(p,pass);
      else await p.getByRole("button",{name:"Join room "+code}).click();
      await expect(p.getByText(/Waiting for host/)).toBeVisible();
      await expect(p.getByRole("heading",{name:code})).toBeVisible();
      await expect(p.getByText("Create guest link")).toHaveCount(0);
      expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await expect(page.getByText(/3\/6 players/)).toBeVisible();
    await page.getByText("Replace link and invalidate old pass").click();
    await expect(page.getByLabel("Invite link")).not.toHaveValue(link);
    await expect(page.getByText(/3\/6 players/)).toBeVisible();
  } finally {for(const p of friends) await p.close();}
});
