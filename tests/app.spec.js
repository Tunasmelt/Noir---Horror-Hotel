import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
async function pickupCapture(page,name){
  if(!process.env.PICKUP_FRAMES)return;
  await mkdir(process.env.PICKUP_FRAMES,{recursive:true});
  await page.evaluate(async()=>{for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);});
  await page.screenshot({path:process.env.PICKUP_FRAMES+"/"+name+".png"});
}
test("practice, controls, cleanup and cast gallery", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Solo practice").click();
  await expect(page.locator("aside")).toContainText("Reception");
  await page.getByLabel("Game audio").click();
  await expect(page.getByLabel("Game audio")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByLabel("Game audio").click();
  await page.keyboard.press("f");
  await expect(page.locator("aside")).toContainText("Light on");
  await page
    .getByLabel("Practice location")
    .selectOption({ label: "Door practice" });
  await expect(page.locator("footer")).toContainText("Open door");
  await page.keyboard.press("e");
  await expect(page.locator("footer")).toContainText("Close door");
  await page.getByText("Leave", { exact: true }).click();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByText("View cast").click();
  await page.getByText("Crawl", { exact: true }).click();
  await page.getByRole("button", { name: "Skeleton" }).click();
  await expect(page.getByRole("button", { name: "Skeleton" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Close-up" }).click();
  await expect(page.getByRole("button", { name: "Full body" })).toBeVisible();
  await page
    .getByLabel("Character", { exact: true })
    .selectOption({ label: "Silencer" });
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.getByText("Back to lobby").click();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("invite a second player, start, move and leave", async ({
  page,
  context,
}) => {
  // Two software-rendered clients share one runner here. A slow runner used up
  // the default 150 seconds during the last checks. Each check keeps its
  // own 45-second limit, so a missing result still fails.
  test.setTimeout(300000);
  await page.addInitScript(() => {
    const Base = window.WebSocket;
    window.WebSocket = class extends Base {
      constructor(...args) {
        super(...args);
        this.addEventListener(
          "message",
          (e) => (window.roomFrame = JSON.parse(e.data)),
        );
      }
    };
  });
  const guest = await context.newPage(),
    errors = [];
  for (const p of [page, guest])
    p.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Create private room").click();
  await expect(page.getByText(/1\/6 players/)).toBeVisible();
  await guest.addInitScript(() => {
    const Base = window.WebSocket;
    window.WebSocket = class extends Base {
      constructor(...args) {
        super(...args);
        window.transport = this;
        this.addEventListener("message", (e) => {
          const d = JSON.parse(e.data);
          this.seat = d.id;
        });
      }
    };
  });
  await guest.goto(page.url());
  await guest.getByText("Join room").click();
  await page.getByText("Start round").click();
  for (const p of [page, guest])
    await expect(p.locator("aside")).toContainText("Stamina");
  const role = await guest.locator("aside small").textContent();
  const seat = await guest.evaluate(() => {
    window.dropped = window.transport;
    window.dropped.close(4011, "Simulated outage");
    return window.dropped.seat;
  });
  expect(seat).toBeGreaterThan(0);
  await expect
    .poll(() => page.evaluate(() => !!window.roomFrame?.s))
    .toBe(true);
  await guest.waitForFunction(
    (id) =>
      window.transport !== window.dropped &&
      window.transport.readyState === 1 &&
      window.transport.seat === id,
    seat,
    { timeout: 45000, polling: 250 },
  );
  await expect(guest.getByText("Reconnecting to hotel…")).toHaveCount(0);
  await expect(guest.locator("aside small")).toHaveText(role);
  const observe = () =>
    page.evaluate((id) => {
      const p = window.roomFrame.s.players.find((q) => q.id === id);
      return { yaw: p.yaw, light: p.light, energy: p.energy, low: p.low, lean: p.lean };
    }, seat);
  const initial = await observe();
  await guest.keyboard.down("ArrowLeft");
  await expect
    .poll(async () => Math.abs((await observe()).yaw - initial.yaw))
    .toBeGreaterThan(0.23);
  await guest.keyboard.up("ArrowLeft");
  await guest.keyboard.down("c");
  await guest.keyboard.down("q");
  try {
    await expect.poll(async () => !!(await observe()).low).toBe(true);
    await expect.poll(async () => (await observe()).lean).toBe(-1);
  } finally {
    await guest.keyboard.up("q");
    await guest.keyboard.up("c");
  }
  await expect.poll(async () => (await observe()).lean).toBe(0);
  await expect.poll(async () => !!(await observe()).low).toBe(false);
  await guest.keyboard.press("f");
  await expect.poll(async () => (await observe()).light).toBe(false);
  await guest.keyboard.down("Shift");
  await guest.keyboard.down("w");
  try {
    // The battery can remain at 100% indefinitely while the lamp is off.
    // Test the stamina meter and the observer's authoritative room packet.
    await Promise.all([
      expect.poll(async () => Number(await guest.getByRole("meter", { name: "Stamina" }).getAttribute("aria-valuenow"))).toBeLessThan(100),
      expect.poll(async () => (await observe()).energy).toBeLessThan(100),
    ]);
  } finally {
    await guest.keyboard.up("w");
    await guest.keyboard.up("Shift");
  }
  await guest.getByText("Leave", { exact: true }).click();
  await expect(page.getByText(/Player left/)).toBeVisible();
  await expect(page.getByLabel("Round debrief")).toContainText("Round interrupted");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe("touchscreen", () => {
  test.use({
    viewport: { width: 393, height: 820 },
    hasTouch: true,
    isMobile: true,
  });
  test("reject a missing room, practice with touch controls and return", async ({
    page,
  }) => {
    await page.goto("/#BAD123");
    await page.getByText("Join room").tap();
    await expect(page.getByRole("alert")).toContainText("Room not found");
    await page.getByText("Solo practice").tap();
    await page.getByRole("button", { name: "Light", exact: true }).tap();
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByText("Injury", { exact: true }).tap();
    await expect(page.locator("aside")).toContainText("Injured");
    await page.getByText("Heal", { exact: true }).tap();
    await page
      .getByLabel("Practice location")
      .selectOption({ label: "Battery practice" });
    await expect(page.locator("footer")).toContainText("Take battery");
    await page.getByRole("button", { name: "Use", exact: true }).tap();
    await expect(page.locator("aside")).toContainText(/7[01]%/);
    await page
      .getByLabel("Practice location")
      .selectOption({ label: "Vault practice" });
    await expect(page.locator("footer")).toContainText("Vault");
    await page.getByRole("button", { name: "Vault", exact: true }).tap();
    await expect(page.getByRole("meter")).toHaveAttribute(
      "aria-valuenow",
      "78",
    );
    await page.getByText("Leave", { exact: true }).tap();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByText("Solo practice")).toBeVisible();
  });
});
test("Lite gallery streams compact rigs and practice can change hands", async ({
  page,
}) => {
  const assets = [];
  page.on("response", (r) => {
    if (r.url().endsWith(".glb") && r.ok())
      assets.push(new URL(r.url()).pathname);
  });
  await page.goto("/?quality=lite");
  await page.getByText("View cast").click();
  await expect(page.getByText("Reach", { exact: true })).toBeVisible();
  expect(assets.filter((path) => path.startsWith("/lite/"))).toHaveLength(6);
  expect(assets.some((path) => path.startsWith("/models/"))).toBe(false);
  await page.getByText("Reach", { exact: true }).click();
  await page.getByText("Back to lobby").click();
  await page.getByText("Solo practice").click();
  await page.getByLabel("Practice hands").selectOption("Medic");
  await expect.poll(() => assets.includes("/hands-lite/Medic.glb")).toBe(true);
  await page.getByText("Leave", { exact: true }).click();
});
test("solo lighting rehearsal, blackout and evidence pickup", async ({
  page,
}) => {
  const faults = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") faults.push(msg.text());
  });
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const spot = page.getByLabel("Practice location");
  const model = page.waitForResponse(
    (r) => r.url().endsWith("/lite/Silencer.glb") && r.ok(),
  );
  await spot.selectOption({ label: "Lighting test" });
  await model;
  await expect(page.locator("aside")).toContainText("Silencer preview");
  await page.getByText("Blackout", { exact: true }).click();
  await expect(page.getByText("Restore", { exact: true })).toBeVisible();
  await spot.selectOption({ label: "Evidence practice" });
  await expect(page.locator("footer")).toContainText("Collect record");
  await page.keyboard.press("e");
  await expect(page.locator("aside")).toContainText("1/3");
  await page.getByText("Leave", { exact: true }).click();
  expect(faults).toEqual([]);
});

test("chase trial, capture, retry and vault practice", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const spot = page.getByLabel("Practice location");
  const hud = page.locator("aside");
  const hint = page.locator("footer");
  await spot.selectOption({ label: "Chase trial" });
  await expect(hint).toContainText("forward to start");
  await page.keyboard.down("w");
  await expect(hud).toContainText("Caught");
  await page.keyboard.up("w");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(hint).toContainText("forward to start");
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect(hud).toContainText("Sprinting");
  await expect(page.getByRole("meter")).not.toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await page.waitForFunction(() =>
    document.querySelector("footer")?.textContent.includes("Vault now"),
  );
  await page.keyboard.press("Space");
  await page.waitForFunction(() =>
    document.querySelector("footer")?.textContent.includes("Move right"),
  );
  await page.keyboard.down("d");
  await expect(hud).toContainText("Escaped");
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  await spot.selectOption({ label: "Vault practice" });
  await expect(hint).toContainText("Vault");
  await page.keyboard.press("Space");
  await expect(hud).toContainText("Stamina 78%");
  await expect(hint).not.toContainText("Vault");
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("battery pickup transfers on contact, and all six hand meshes load", async ({
  page,
}) => {
  const faults = [],
    hands = new Set();
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("response", (r) => {
    const path = new URL(r.url()).pathname;
    if (r.ok() && path.startsWith("/hands/")) hands.add(path);
  });
  await page.goto("/?quality=full");
  await page.getByText("Solo practice").click();
  const spot = page.getByLabel("Practice location");
  await spot.selectOption({ label: "Battery practice" });
  await expect(page.locator("footer")).toContainText("Take battery");
  await expect(page.locator("aside")).toContainText("12%");
  await page.keyboard.press("e");
  await expect(page.locator("aside")).toContainText("72%");
  await expect(page.locator("footer")).not.toContainText("Take battery");
  for (const role of [
    "Detective",
    "Hacker",
    "Medic",
    "Insider",
    "Journalist",
    "Silencer",
  ]) {
    await page.getByLabel("Practice hands").selectOption(role);
    await expect.poll(() => hands.has("/hands/" + role + ".glb")).toBe(true);
  }
  await spot.selectOption({ label: "Evidence practice" });
  await expect(page.locator("footer")).toContainText("Collect record");
  await page.keyboard.press("e");
  await expect(page.locator("aside")).toContainText("1/3");
  await page.getByText("Leave", { exact: true }).click();
  expect(faults).toEqual([]);
});
test("inspect each hotel object, drag, zoom and release the viewer", async ({
  page,
}) => {
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Objects", exact: true }).click();
  const picker = page.getByLabel("Hotel object");
  await expect(picker.locator("option")).toHaveCount(14);
  for (let i = 0; i < 14; i++) {
    await picker.selectOption(String(i));
    await expect(page.getByRole("heading")).toHaveText(
      await picker.locator("option:checked").textContent(),
    );
  }
  await expect(page.locator(".objectInfo")).toContainText("Pickup");
  await page.getByLabel("Zoom in").click();
  const rect = await page.locator("canvas").boundingBox();
  await page.mouse.move(rect.x + 65, rect.y + 65);
  await page.mouse.down();
  await page.mouse.move(rect.x + 155, rect.y + 45);
  await page.mouse.up();
  await page.getByText("Back to lobby").click();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(faults).toEqual([]);
});

test("hold an awarded record, turn it, release and keep one award", async ({
  page,
}) => {
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") failures.push(m.text());
  });
  await page.goto("/?quality=full");
  await page.getByText("Solo practice").click();
  await page
    .getByLabel("Practice location")
    .selectOption({ label: "Evidence practice" });
  await expect(page.locator("footer")).toContainText("Hold to inspect");
  if (!(await page.locator("aside").textContent()).includes("Light on"))
    await page.keyboard.press("f");
  await expect(page.locator("aside")).toContainText("Light on");
  await page.keyboard.down("e");
  await expect(page.locator(".inspectHint")).toContainText(
    "Use the roof radio",
  );
  await page.mouse.move(300, 215);
  await page.mouse.down();
  await page.mouse.move(401, 230);
  await page.mouse.up();
  await page.keyboard.down("ArrowLeft");
  await expect(page.locator(".inspectHint")).toContainText("Release to stow");
  await page.keyboard.up("ArrowLeft");
  // The stowed visual lamp must not change the shared switch state.
  await page.keyboard.press("f");
  await expect(page.locator("aside")).toContainText("Light off");
  await expect(page.locator(".inspectHint")).toContainText("Release to stow");
  await pickupCapture(page,"full-record");
  await page.keyboard.up("e");
  await expect(page.locator(".inspectHint")).toHaveCount(0);
  await expect(page.locator("aside")).toContainText("1/3");
  await expect(page.locator("aside")).toContainText("Light off");
  await expect(page.getByLabel("Practice location").locator("option:checked")).toHaveText("Evidence practice");
  await pickupCapture(page,"full-record-restored");
  await page.getByText("Leave", { exact: true }).click();
  expect(failures).toEqual([]);
});
test.describe("portrait inspection", () => {
  test.use({
    viewport: { width: 393, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  test("hold Use on a battery, release and keep exactly one charge", async ({
    page,
  }) => {
    await page.goto("/?quality=lite");
    await page.getByText("Solo practice").tap();
    await page
      .getByLabel("Practice location")
      .selectOption({ label: "Battery practice" });
    await expect(page.locator("footer")).toContainText("Hold to inspect");
    const b = await page
      .getByRole("button", { name: "Use", exact: true })
      .boundingBox();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: b.x + b.width * 0.5, y: b.y + b.height * 0.5 }],
    });
    await expect(page.locator(".inspectHint")).toContainText("Battery");
    await expect(page.locator("aside")).toContainText("72%");
    await pickupCapture(page,"portrait-battery");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator(".inspectHint")).toHaveCount(0);
    await expect(page.locator("aside")).toContainText("72%");
    await page.getByText("Leave", { exact: true }).tap();
  });
});
test.describe("reception playtest", () => {
  test.use({
    viewport: { width: 393, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  test("touch rings the desk bell while muted and diagnostics survive rotation", async ({
    page,
  }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/?quality=lite&stats=1");
    await page.getByText("Solo practice").tap();
    await page.getByLabel("Game audio").tap();
    await page
      .getByLabel("Practice location")
      .selectOption({ label: "Desk bell" });
    await expect(page.locator("footer")).toContainText("Ring desk bell");
    await page.getByRole("button", { name: "Use", exact: true }).tap();
    await expect(page.getByRole("status")).toContainText("Reception bell");
    await expect(page.getByTestId("frame-stats")).toContainText("fps");
    await page.setViewportSize({ width: 820, height: 393 });
    await expect(page.locator("canvas")).toHaveCSS("width", "820px");
    await expect(page.locator("footer")).toContainText("Ring desk bell");
    await page.getByText("Leave", { exact: true }).tap();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
test("open the guest drawer, search the kitchen and trigger the delayed timer", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const select = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  await select.selectOption({ label: "Guest drawer" });
  await expect(hint).toContainText("Search drawers");
  await page.keyboard.press("e");
  await expect(hint).toContainText("left lift");
  await select.selectOption({ label: "Kitchen cupboard" });
  await expect(hint).toContainText("Open cupboard");
  await page.keyboard.press("e");
  await expect(hint).toContainText("Wind timer");
  await page.keyboard.press("e");
  await expect(hint).toContainText("Timer wound");
  await expect(page.getByRole("status")).toContainText("Kitchen timer", {
    timeout: 14000,
  });
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});
test("look down in Lite, crouch, switch the body and return to reception", async ({
  page,
}) => {
  const errors = [],
    loaded = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.ok() && r.url().includes("/lite/"))
      loaded.push(r.url().split("/").pop());
  });
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const select = page.getByLabel("Practice location");
  await select.selectOption({ label: "Body practice" });
  await expect.poll(() => loaded).toContain("Detective.glb");
  await page.keyboard.down("c");
  await page.getByLabel("Practice hands").selectOption("Medic");
  await expect.poll(() => loaded).toContain("Medic.glb");
  await page.keyboard.up("c");
  await select.selectOption({ label: "Reception" });
  await page.getByText("Leave", { exact: true }).click();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the desk phone, generator, CCTV, transmission, lift and hiding work in practice", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer"),
    hud = page.locator("aside");
  const use = async (label, action) => {
    await area.selectOption({ label });
    await expect(hint).toContainText(action);
    await page.keyboard.press("e");
  };
  await use("Telephone", "Check telephone");
  await expect(hint).toContainText("Both exits");
  await expect(hint).not.toContainText("E · Recorded");
  await use("Generator restart", "Restart generator");
  await expect(hint).toContainText("Power restored");
  await use("Night watch", "View corridor camera");
  await expect(hud).toContainText("Corridor CCTV");
  await page.keyboard.press("e");
  await expect(hud).toContainText("Security");
  await use("Radio test", "Transmit");
  await expect(hint).toContainText("Signal sent");
  await use("Roof lift", "Lift to Roof");
  await expect(hud).toContainText("Rooftop");
  await expect(hud).toContainText("0/3");
  await use("Wardrobe", "Hide in wardrobe");
  await expect(hint).toContainText("Leave hiding place");
  await page.keyboard.press("e");
  await expect(hint).toContainText("Hide in wardrobe");
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("isolated capture and rescue practice, retry and return", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  for (const action of ["Capture", "Rescue"]) {
    await area.selectOption({ label: action + " practice" });
    await expect(hint).toContainText("E · " + action);
    await page.keyboard.press("e");
    await expect(hint).toContainText(action + " complete");
    await page.keyboard.press("e");
    await expect(hint).toContainText("E · " + action);
  }
  await area.selectOption({ label: "Reception" });
  await expect(page.locator("aside")).toContainText("0/3");
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("the floor plan fits a phone, zooms, and leads back to the lobby", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 820 });
  await page.goto("/");
  await page.getByRole("button", { name: "Floor plan" }).click();
  const image = page.getByRole("img", { name: /Hollow Hotel floor plan/ });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((i) => i.naturalWidth)).toBe(1440);
  expect((await image.boundingBox()).width).toBeLessThanOrEqual(393);
  await page.getByRole("button", { name: "Zoom in" }).click();
  expect((await image.boundingBox()).width).toBeGreaterThan(1000);
  await page.getByRole("button", { name: "Fit plan" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Solo practice")).toBeVisible();
});
test("practice can enter each north area and walk from Room 103 into the arcade", async ({
  page,
}) => {
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const picker = page.getByLabel("Practice location");
  for (const name of [
    "North Arcade",
    "Winter Salon",
    "Laundry",
    "Room 104",
    "Room 103",
  ]) {
    await picker.selectOption({ label: name });
    await expect(page.locator("aside small")).toContainText(name);
    await expect(page.locator("canvas")).toBeFocused();
  }
  // Strafing left with this starting yaw goes mostly south. Use the open doorway.
  await page.keyboard.down("a");
  try {
    await expect(page.locator("aside small")).toContainText("North Arcade", {
      timeout: 12000,
    });
  } finally {
    await page.keyboard.up("a");
  }
  await page.getByText("Leave", { exact: true }).click();
});

test("staff shutter and gallery lighting respond from both sides of the shortcut", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  await area.selectOption({ label: "Staff passage" });
  await expect(hint).toContainText("Close shutter");
  await page.keyboard.press("e");
  await expect(page.getByRole("status")).toContainText("Staff shutter");
  await area.selectOption({ label: "Security shutter" });
  await expect(hint).toContainText("Check shutter");
  await area.selectOption({ label: "Gallery lights" });
  await expect(hint).toContainText("Dim gallery");
  await page.keyboard.press("e");
  await expect(hint).toContainText("Gallery dimmed");
  await expect(hint).toContainText("Restore gallery");
  await page.keyboard.press("e");
  await expect(hint).toContainText("Gallery lights on");
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("Heron and Swift reveal distinct clues and allow a round trip under either bed", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  for (const [room, clue] of [
    ["Heron", "shutter"],
    ["Swift", "salon"],
  ]) {
    await area.selectOption({ label: room + " drawer" });
    await expect(hint).toContainText("Search drawers");
    await page.keyboard.press("e");
    await expect(hint).toContainText(clue);
    await area.selectOption({ label: room + " bed" });
    await expect(hint).toContainText("Hide under bed");
    await page.keyboard.press("e");
    await expect(hint).toContainText("Leave hiding place");
    await page.keyboard.press("e");
    await expect(hint).toContainText("Hide under bed");
  }
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});
test("linen camera, kitchen extractor and washer can be operated from practice", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const select = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  await select.selectOption({ label: "Linen camera" });
  await expect(hint).toContainText("View linen camera");
  await page.keyboard.press("e");
  await expect(page.locator("aside")).toContainText("Linen CCTV");
  await page.keyboard.press("e");
  await expect(hint).toContainText("View linen camera");
  for (const [area, name] of [
    ["Kitchen extractor", "extractor"],
    ["Washer", "washer"],
  ]) {
    await select.selectOption({ label: area });
    await expect(hint).toContainText("Start " + name);
    await page.keyboard.press("e");
    await expect(page.getByRole("status")).toContainText(new RegExp(name, "i"));
    await expect(hint).toContainText("Stop " + name);
    await page.keyboard.press("e");
    await expect(hint).toContainText("stopped");
  }
  await select.selectOption({ label: "Linen passage" });
  await expect(page.locator("aside")).toContainText("Linen passage");
  expect(errors).toEqual([]);
});

test("basement lift, emergency route and both maintenance lockers", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer"),
    hud = page.locator("aside");
  await area.selectOption({ label: "Basement lift" });
  await expect(hint).toContainText("Lift to Basement");
  await page.keyboard.press("e");
  await expect(hud).toContainText("Basement");
  await area.selectOption({ label: "Emergency route" });
  await expect(hud).toContainText("Boiler room");
  for (const label of ["Boiler locker", "Workshop locker"]) {
    await area.selectOption({ label });
    await expect(hint).toContainText("Hide in locker");
    await page.keyboard.press("e");
    await expect(hint).toContainText("Leave hiding place");
    await page.keyboard.press("e");
    await expect(hint).toContainText("Hide in locker");
  }
  await page.getByText("Leave", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("roof transmission and both exit drills stay isolated", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const area = page.getByLabel("Practice location"),
    hint = page.locator("footer");
  await area.selectOption({ label: "North catwalk" });
  await expect(page.locator("aside")).toContainText("Return lift");
  await expect(page.locator("aside")).toContainText("Rooftop");
  await area.selectOption({ label: "Radio test" });
  await expect(hint).toContainText("Transmit");
  await page.keyboard.press("e");
  await expect(page.locator("body")).toContainText("Signal sent");
  for (const label of ["West exit", "East exit"]) {
    await area.selectOption({ label });
    await expect(hint).toContainText("Escape");
    await expect(page.locator("aside")).toContainText(label);
    await page.keyboard.press("e");
    await expect(hint).toContainText("Escaped");
  }
  await area.selectOption({ label: "Courtyard" });
  await expect(hint).not.toContainText("Escaped");
  expect(errors).toEqual([]);
});

test("walk both ways through the kitchen passage", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const picker = page.getByLabel("Practice location"),
    room = page.locator("aside small");
  for (const [from, to] of [
    ["Kitchen", "Security"],
    ["Security", "Kitchen"],
  ]) {
    await picker.selectOption({ label: from + " passage" });
    await expect(room).toContainText(from);
    await expect(page.locator("canvas")).toBeFocused();
    await page.keyboard.down("w");
    try {
      await expect(room).toContainText(to);
    } finally {
      await page.keyboard.up("w");
    }
  }
  expect(errors).toEqual([]);
});

test("injured crawl stows the lamp and restores the selected switch state", async ({ page }) => {
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  const hud = page.locator("aside");
  await expect(hud).toContainText("Reception");
  await page.getByText("Injury", { exact: true }).click();
  await expect(hud).toContainText("Injured");
  await page.keyboard.press("f");
  await expect(hud).toContainText("Light on");
  await page.keyboard.down("c");
  await page.keyboard.down("w");
  await expect(hud).toContainText("Light off");
  await page.keyboard.up("w");
  await page.keyboard.up("c");
  await expect(hud).toContainText("Light on");
  await page.keyboard.press("f");
  await expect(hud).toContainText("Light off");
  await page.keyboard.down("c");
  await page.getByText("Heal", { exact: true }).click();
  await page.keyboard.up("c");
  await expect(hud).not.toContainText("Injured");
  await expect(hud).toContainText("Light off");
});
