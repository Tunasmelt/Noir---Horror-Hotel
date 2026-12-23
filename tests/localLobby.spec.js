import { test, expect } from "@playwright/test";
test("loopback host explains LAN joins and a phone-sized guest joins by code", async ({page,browser})=>{
  await page.goto("/");
  await page.getByText("Create private room").click();
  await expect(page.getByText(/1\/6 players/)).toBeVisible();
  const code = await page.locator("h2").textContent();
  await page.getByText("Copy invite link").click();
  await expect(page.getByText(/only works on this computer/)).toBeVisible();
  const guest = await browser.newPage({viewport:{width:393,height:820},hasTouch:true,isMobile:true});
  try {
    await guest.goto(new URL("/",page.url()).href);
    await guest.getByLabel("Room code").fill(code.toLowerCase());
    await guest.getByText("Join room").tap();
    await expect(page.getByText(/2\/6 players/)).toBeVisible();
    await expect(guest.getByText(/Waiting for host/)).toBeVisible();
    await guest.getByText("Leave room").tap();
    await expect(page.getByText(/1\/6 players/)).toBeVisible();
  } finally { await guest.close(); }
});
