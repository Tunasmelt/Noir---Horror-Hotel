import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import WebSocket from "ws";
import { once } from "node:events";
import { start } from "../shared/match.js";
import { completedRound } from "../src/roundDebrief.js";

test("finished lobby renders anonymous debrief on phone and exports original round totals", async ({page}) => {
  await page.setViewportSize({width:393,height:820});
  const state=start([111,222,333,444,555,666]);
  state.end="Player left — restart round"; state.time=780;
  state.found=[0,1]; state.players[1].captures=2; state.players[1].rescues=1;
  let peer, sent=[];
  await page.routeWebSocket("**/room/**",ws=>{
    peer=ws; ws.onMessage(m=>sent.push(JSON.parse(m)));
    ws.send(JSON.stringify({id:111,host:true,count:5,s:state,token:"secret-token"}));
  });
  await page.goto("/#ABC123");
  await page.getByRole("button",{name:"Join room"}).click();
  const debrief=page.getByLabel("Round debrief");
  await expect(debrief.getByRole("heading")).toHaveText("Round interrupted");
  await expect(debrief).toContainText("6 players");
  await expect(debrief).toContainText("2:00");
  await expect(debrief).toContainText("2/3");
  await expect(debrief).toContainText("Not counted as a win");
  await expect(page.getByText("5/6 players")).toBeVisible();
  await expect(page.getByLabel("Record local performance")).not.toBeChecked();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(393);
  if(process.env.DEBRIEF_SCREEN) await page.screenshot({path:process.env.DEBRIEF_SCREEN,fullPage:true});
  const downloaded=page.waitForEvent("download");
  await debrief.getByRole("button",{name:"Download round JSON"}).click();
  const file=await downloaded;
  expect(file.suggestedFilename()).toBe("NOIR-round.json");
  const report=JSON.parse(await readFile(await file.path(),"utf8"));
  expect(report).toEqual(completedRound(state,111));
  expect(JSON.stringify(report)).not.toMatch(/ABC123|secret-token|111|222/);
  await page.getByRole("button",{name:"Start round"}).click();
  await expect.poll(()=>sent.some(m=>m.start&&m.prepare)).toBe(true);
  // A later lobby join, without a seat in that historical snapshot, must not
  // inherit the previous match report even though the server still has it.
  peer.send(JSON.stringify({id:999,host:false,count:6,s:state,token:"new-secret"}));
  await expect(debrief).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Start round"})).toHaveCount(0);
  await expect(page.getByText("Waiting for host")).toBeVisible();
});

test("offline log can load a round export without adding duplicates or accepting malformed data",async({page})=>{
  const state=start([1,2,3,4,5]);state.end="The Silencer wins";state.time=0;
  const round=completedRound(state,1);
  await page.goto("file://"+resolve("docs/Session.html"));
  const input=page.getByLabel("Load a round report");
  const load=payload=>input.setInputFiles({name:"NOIR-round.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))});
  await load(round);
  await expect(page.getByText(/Round loaded/)).toBeVisible();
  await expect(page.getByLabel("Elapsed seconds")).toHaveValue("900");
  await expect(page.getByLabel("Outcome")).toHaveValue("Silencer");
  await expect(page.locator("#historyList li")).toHaveCount(0);
  await page.getByRole("button",{name:"Add round"}).click();
  await expect(page.locator("#historyList li")).toHaveCount(1);
  await load({...round,round:{...round.round,elapsedSeconds:-1}});
  await expect(page.getByText(/Could not read/)).toBeVisible();
  await expect(page.locator("#historyList li")).toHaveCount(1);
});

test("winning debrief uses the shared extraction result and is available to a guest",async({page})=>{
  await page.setViewportSize({width:640,height:400});
  const state=start([1,2,3,4,5]);
  state.end="Investigators escaped";state.time=824;
  state.sent=true;state.found=[0,1,2];
  state.players.slice(1,4).forEach(p=>p.out=true);
  await page.routeWebSocket("**/room/**",ws=>{
    ws.send(JSON.stringify({id:2,host:false,count:5,s:state,token:"synthetic"}));
  });
  await page.goto("/#WIN123");
  await page.getByRole("button",{name:"Join room"}).click();
  const debrief=page.getByLabel("Round debrief");
  await expect(debrief.getByRole("heading")).toHaveText("Investigators escaped");
  await expect(debrief).toContainText("3/4");
  await expect(debrief).toContainText("1:16");
  await expect(debrief).toContainText("Sent");
  await expect(debrief.getByText(/Not counted/)).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Start round"})).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(640);
});

test("live room departure reaches the host debrief even during preparation",async({page})=>{
  await page.goto("/?quality=lite");
  await page.getByRole("button",{name:/Create private room/}).click();
  await expect(page.getByText(/1\/6 players/)).toBeVisible();
  const code=await page.locator(".waiting h2").textContent();
  const url=new URL("/room/"+code,page.url());url.protocol="ws:";
  const guest=new WebSocket(url);
  try{
    await once(guest,"open");
    await expect(page.getByText(/2\/6 players/)).toBeVisible();
    const gameStarted=new Promise(resolve=>{
      guest.on("message",raw=>{if(JSON.parse(raw).s)resolve()});
    });
    await page.getByRole("button",{name:"Start round"}).click();
    await gameStarted;
    guest.close(4004,"Leave");
    const debrief=page.getByLabel("Round debrief");
    await expect(debrief.getByRole("heading")).toHaveText("Round interrupted");
    await expect(debrief).toContainText("2 players");
    await expect(page.getByText(/1\/6 players/)).toBeVisible();
    await expect(page.getByRole("button",{name:"Start round"})).toBeDisabled();
  }finally{guest.terminate();}
});
