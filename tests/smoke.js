import WebSocket from "ws";
import assert from "node:assert/strict";
import { once } from "node:events";
const peers = [];
const timeout = setTimeout(
  () => process.exit(1),
  process.env.NOIR_EXTENDED === "1" ? 95000 : 55000,
);
const room = Math.random().toString(36).slice(2, 8).toUpperCase();
for (let i = 0; i < 6; i++) {
  const ws = new WebSocket(
    "ws://127.0.0.1:" +
      (process.env.PORT || 3000) +
      "/room/" +
      room +
      (i === 0 ? "?create=1" : ""),
  );
  ws.on("message", (buf) => (ws.state = JSON.parse(buf)));
  await once(ws, "open");
  peers.push(ws);
}
const wait = async (f) => {
  while (!f()) await new Promise((r) => setTimeout(r, 25));
};
peers[0].send('{"start":true}');
await wait(() => peers.every((c) => c.state?.s?.players.length === 6));
const roles = peers[0].state.s.players;
assert.equal(roles.filter((p) => p.hunter).length, 1);
const { id } = roles.find((p) => p.x === 0 && p.z === 8);
const runner = peers.find((c) => c.state.id === id);
runner.send(JSON.stringify({ x: 0, z: 0, yaw: 0, pitch: -7, light: true }));
const player = (c) => c.state.s.players.find((p) => p.id === id);
await wait(() => peers.every((c) => player(c).pitch === -1.54));
console.log("All clients received bounded aim pitch");
const across = (id, match) =>
  wait(() =>
    peers.every((c) => match(c.state.s.players.find((p) => p.id === id))),
  );
for (const enabled of [
  () => true,
  (i) => i % 2 === 1,
  (i) => i % 2 === 0,
  () => false,
]) {
  peers.forEach((c, i) =>
    c.send(
      JSON.stringify({
        x: 0,
        z: 0,
        light: enabled(i),
        yaw: 0.2 * i,
        pitch: -0.1 * i,
      }),
    ),
  );
  await wait(() =>
    peers.every((c) =>
      peers.every((seat, i) => {
        const q = c.state.s.players.find((q) => q.id === seat.state.id);
        return (
          q.light === enabled(i) && q.yaw === 0.2 * i && q.pitch === -0.1 * i
        );
      }),
    ),
  );
}
console.log(
  "All six clients saw every torch switch, yaw and pitch across four patterns",
);
// Clear the landing behind the desk, where the Silencer spawns.
const hunter = peers.find((c) => c.state.id === roles.find((p) => p.hunter).id);
hunter.send(JSON.stringify({ x: 1, z: 0, yaw: 0 }));
const guest = roles.find((q) => q.x === 0 && q.z === 6.5);
const visitor = peers.find((c) => c.state.id === guest.id);
async function sidestep(x, done) {
  visitor.send(JSON.stringify({ x, z: 0, yaw: 0 }));
  await across(guest.id, done);
  visitor.send(JSON.stringify({ x: 0, z: 0, yaw: 0 }));
}
await sidestep(1, (p) => p.x > 0.72);
let sent = false;
const timer = setInterval(() => {
  const p = player(runner);
  const vault = !sent && p.z <= -4.24;
  sent ||= vault;
  runner.send(
    JSON.stringify({ x: 0, z: p.vault ? 0 : -1, yaw: 0, run: true, vault }),
  );
}, 30);
await wait(() =>
  peers.every((c) => player(c).boost === 1 && player(c).energy < 98),
);
await wait(() => peers.every((c) => player(c).vault?.fast));
clearInterval(timer);
runner.send(JSON.stringify({ x: 0, z: 0, yaw: 0 }));
await wait(() => peers.every((c) => player(c).landings === 1));
for (const c of peers) {
  assert.equal(player(c).z, -7.46);
  assert.equal(c.state.s.scuffs?.[0]?.seq, 1);
  assert.equal(c.state.s.rattles?.[0]?.seq, 1);
  assert.ok(player(c).energy < 35);
}
console.log("Shared sprint trail and vault impact reached all six clients");
// Move a second investigator along a straight path to the bell.
await sidestep(-1, (p) => p.x < 0.07);
const walk = setInterval(() => {
  visitor.send(JSON.stringify({ x: 0, z: -1, yaw: -0.052 }));
}, 30);
await wait(
  () => visitor.state.s.players.find((p) => p.id === guest.id).z <= -5.01,
);
clearInterval(walk);
visitor.send(JSON.stringify({ x: 0, z: 0, yaw: 0, use: true }));
await wait(() => peers.every((c) => c.state.s.bell?.seq === 1));
console.log("All six clients received the same reception bell strike");
await across(guest.id, (p) => !p.gesture);
visitor.send(
  JSON.stringify({
    x: 0,
    z: 0,
    yaw: -0.48,
    pitch: -0.22,
    light: true,
    use: true,
  }),
);
await across(
  guest.id,
  (p) => p.gesture?.station === "phone" && p.gesture.heard && p.light,
);
await across(guest.id, (p) => p.gesture?.returned);
await across(guest.id, (p) => !p.gesture);
console.log(
  "All six clients saw pickup, listening and replacement of the receiver",
);
// Reach the timer through the ordinary controls of a third investigator.
const cookID = roles.find((q) => q.x > 1 && q.z === 8).id;
let driver = peers.find((c) => c.state.id === cookID);
const locate = () =>
  driver.state.s.players.find((q) => q.id === driver.state.id);
const send = (input = {}) =>
  driver.send(JSON.stringify({ x: 0, z: 0, yaw: -Math.PI / 2, ...input }));
async function approach(x, z) {
  await wait(() => {
    const q = locate(),
      dx = x - q.x,
      dz = z - q.z;
    if (Math.hypot(dx, dz) < 0.17) {
      send();
      return true;
    }
    send({ z: -1, yaw: Math.atan2(-dx, -dz) });
    return false;
  });
}
await approach(3, 5);
send({ use: true });
await wait(() =>
  peers.every((c) => c.state.s.open[3] && !c.state.s.swings?.[3]),
);
await approach(6.6, 5);
await approach(6.6, 7.71);
await approach(11.1, 7.71);
send({ use: true });
await wait(() => peers.every((c) => c.state.s.fixtures?.pantry?.age > 0.8));
send({ use: true });
await wait(() =>
  peers.every(
    (c) => c.state.s.timer?.seq === 1 && c.state.s.timer.remaining > 9,
  ),
);
await wait(() =>
  peers.every(
    (c) =>
      c.state.s.timer?.seq === 1 &&
      c.state.s.timer.remaining <= 8 &&
      c.state.s.timer.remaining > 6.4,
  ),
);
console.log(
  "All six clients synced the kitchen door, sliding cupboard and delayed alarm",
);
driver = peers.find(
  (c) => c.state.id === roles.find((q) => q.x < -1 && q.z === 8).id,
);
await approach(-1.8, 0);
await approach(-2.77, -3.4);
await approach(-2.77, -8.25);
send({ yaw: 0, use: true });
await across(
  driver.state.id,
  (p) => p.gesture?.station?.startsWith("lift") && !p.gesture.transferred,
);
await across(driver.state.id, (p) => p.x === -40 && p.z === 4.1);
await approach(-40, -2.36);
send({ yaw: 0, pitch: -0.44, use: true, light: true });
await across(
  driver.state.id,
  (p) => p.gesture?.station === "breaker" && p.gesture.committed,
);
console.log(
  "All six clients received the lift press, floor transfer and generator check",
);
if (process.env.NOIR_EXTENDED === "1") {
  const fourth = driver;
  driver = hunter;
  await approach(0.84, -7.94);
  send({ yaw: 1.9, use: true, light: true });
  await across(id, (p) => p.caught);
  await across(hunter.state.id, (p) => p.gesture?.partner === id);
  console.log("Capture and assisting pose reached all six seats");
  driver = peers.find(
    (c) => c.state.id === roles.find((q) => q.x < -1 && q.z === 6.5).id,
  );
  await approach(-3, 5);
  send({ yaw: 2.11, use: true });
  await wait(() =>
    peers.every((c) => c.state.s.open[1] && !c.state.s.swings?.[1]),
  );
  await approach(-6.45, 5);
  await approach(-6.45, 2.56);
  await approach(-5.47, 2.56);
  send({ yaw: 0, use: true, light: true });
  await across(driver.state.id, (p) => p.hidden === 2 && !p.light);
  await across(driver.state.id, (p) => !p.gesture);
  send({ yaw: 0, use: true });
  await across(driver.state.id, (p) => p.hidden == null);
  console.log(
    "All six seats saw Room 102 open, a lit player hide and the light go out",
  );
  await approach(-7.08, 3.53);
  await approach(-11, 3.53);
  send({ yaw: 0, use: true });
  await across(
    driver.state.id,
    (p) => p.gesture?.collected && p.gesture.record === 1,
  );
  await wait(() => peers.every((c) => c.state.s.found.includes(1)));
  console.log("One shared record reached all six seats");
  driver = fourth;
  await approach(-40, 4.24);
  send({ yaw: Math.PI, use: true });
  await across(driver.state.id, (p) => p.x === -2.77 && p.z === -8.15);
  await approach(-0.92, -7.87);
  send({ use: true, light: true });
  await across(id, (p) => !p.caught && p.injured > 19);
  await across(driver.state.id, (p) => p.gesture?.partner === id);
  driver = runner;
  send({ low: true, light: true });
  await across(id, (p) => p.motion === "Prone" && !p.light);
  send({ low: false, light: true });
  await across(id, (p) => p.motion === "Idle" && p.light);
  console.log(
    "Return lift, rescue, prone light stow and standing relight synced across six seats",
  );
  driver = visitor;
  await approach(1.8, -1);
  await approach(2.24, -0.04);
  const power = setInterval(() => send({ light: true }), 50);
  await across(guest.id, (p) => p.battery < 98);
  clearInterval(power);
  send({ use: true, light: true });
  await across(
    guest.id,
    (p) => p.gesture?.collected && p.gesture.cell && p.battery > 99,
  );
  await wait(() => peers.every((c) => c.state.s.taken.length === 1));
  console.log("All six seats recorded one battery transfer after a real drain");
}
peers.pop().close(4004, "Leave");
await wait(() => peers.every((c) => c.state.s.end));
peers.forEach((c) => c.close());
clearTimeout(timeout);
console.log(
  "Six clients synced roles, sprint, stamina, running vault, landing and disconnect",
);
