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
