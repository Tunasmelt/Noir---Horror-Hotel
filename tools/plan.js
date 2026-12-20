import { latchEnd } from "../shared/props.js";
import { opening, panels } from "../shared/foyer.js";
import {
  walls,
  solid,
  exits,
  doors,
  items,
  lifts,
  hiding,
  terminal,
  breaker,
} from "../shared/world.js";
import { northGates, locked } from "../shared/north.js";
import { writeFile } from "node:fs/promises";
const gold = "#e7bd7e",
  ivory = "#fff0d4",
  mint = "#84dfc0",
  blue = "#88cced",
  red = "#f5917d";
const pieces = [];
const add = (s) => pieces.push(s);
const rect = (x, y, w, h, fill, stroke = "none", sw = 1) =>
  add(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
  );
const line = (x, y, a, b, color, w = 2) =>
  add(
    `<path d="M${x} ${y} L${a} ${b}" stroke="${color}" stroke-width="${w}"/>`,
  );
function text(
  v,
  x,
  y,
  size = 21,
  c = ivory,
  align = "middle",
  face = "sans-serif",
  space = 0,
) {
  add(
    `<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" fill="${c}" font-family="${face}" letter-spacing="${space}">${v}</text>`,
  );
}
function token(t, x, y, color) {
  add(
    `<circle cx="${x}" cy="${y}" r="17" fill="#111818" stroke="${color}" stroke-width="2.6"/>`,
  );
  text(t, x, y + 7, 20, color);
}
add(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1520" viewBox="0 0 1440 1520" role="img" aria-label="Hollow Hotel floor plan including the North Arcade, roof and basement">',
);
rect(0, 0, 1440, 1520, "#0e1519");
for (const m of [21, 28])
  rect(m, m, 1440 - 2 * m, 1520 - 2 * m, "none", "#97794e");
text(
  "N O I R     /     THE HOLLOW HOTEL",
  68,
  78,
  22,
  gold,
  "start",
  "sans-serif",
  3,
);
text("Hotel floor plan", 65, 143, 56, ivory, "start", "Georgia,serif");
text("G R O U N D    F L O O R    /    0 1", 886, 141, 18, gold, "end");
line(65, 164, 1375, 164, gold, 1);
line(931, 192, 931, 1454, "#8f734c", 1);
const sx = 450,
  sy = 835,
  scale = 27;
const X = (x) => sx + x * scale,
  Y = (z) => sy + z * scale;
function zone(x, z, w, h, fill) {
  rect(X(x), Y(z), w * scale, h * scale, fill);
}
zone(-14, -22, 28, 32, "#283437");
zone(14, -22, 2.8, 12, "#34535c");
zone(-14, -22, 28, 12, "#234a47");
zone(-14, -14, 28, 4, "#64353a");
zone(-4, -10, 8, 20, "#553139");
zone(-7, 10, 14, 10, "#1c3935");
function envelope(x0, ox, oy, k) {
  for (const [x, z, w, d] of solid.filter(([x]) => Math.abs(x - x0) < 18)) {
    rect(
      ox + (x - x0 - w / 2) * k,
      oy + (z - d / 2) * k,
      w * k,
      d * k,
      "#161c20",
      "#857660",
      1.3,
    );
  }
  for (const [x, z, w, d] of walls.filter(([x]) => Math.abs(x - x0) < 18)) {
    const desk = z === -6.5 && x === 0;
    rect(
      ox + (x - x0 - w / 2) * k,
      oy + (z - d / 2) * k,
      w * k,
      d * k,
      desk ? "#ba915c" : "#e4c899",
    );
  }
}
envelope(0, sx, sy, scale);
for (const g of northGates) {
  const x = X(g.x),
    y = Y(g.z);
  line(
    x - (g.side ? 0 : 19),
    y - (g.side ? 19 : 0),
    x + (g.side ? 0 : 19),
    y + (g.side ? 19 : 0),
    mint,
    4,
  );
}
for (const [i, [x, z]] of doors.entries()) {
  const end = latchEnd(i);
  line(X(x), Y(z - 1), X(x), Y(z + 1), gold, 4);
  add(
    `<path d="M${X(x)} ${Y(z + end)} q${Math.sign(x) * 54} 0 ${Math.sign(x) * 54} ${-54 * end} h${-Math.sign(x) * 54}" fill="none" stroke="${gold}" stroke-dasharray="5 4" stroke-width="2"/>`,
  );
}
for (const q of locked) token("×", X(q.x - Math.sign(q.x) * 0.82), Y(q.z), red);
for (const q of items) token("F", X(q.x), Y(q.z), gold);
for (const q of hiding.filter((q) => q.x > -25))
  token("H", X(q.x), Y(q.z), mint);
for (const q of exits) token("E", X(q.x), Y(q.z), mint);
for (const l of lifts.filter((l) => Math.abs(l.x) < 25))
  token(l.x < 0 ? "B" : "R", X(l.x), Y(l.z + 0.42), blue);
function label(s, x, z, size = 21) {
  text(s, X(x), Y(z) + 7, size);
}
label("103", -10, -19.55, 26);
label("104", -3, -19.55, 26);
label("Winter Salon", 4, -19.55, 22);
label("Laundry", 11, -19.55, 21);
label("LINEN", 15.4, -15.8, 17);
label("NORTH ARCADE", -0.45, -12.14, 22);
label("101", -9.3, -1.61, 27);
label("102", -9.3, 8.62, 27);
label("Security", 7, -6.99, 22);
label("Kitchen", 7, 2.68, 22);
label("Reception", 0, -4.75, 23);
label("Gallery", 0, 2.6, 23);
label("Courtyard", 0, 11.71, 23);
text("START", X(0), Y(7.9), 17, gold, "middle", "sans-serif", 3);
text("N", X(-11.2), Y(12.15), 20, gold);
add(`<path d="M${X(-11.2)} ${Y(12.5)}l-15 58 15 -12 15 12Z" fill="${gold}"/>`);
line(103, 1352, 248, 1352, gold, 4);
for (const x of [103, 248]) line(x, 1343, x, 1361, gold);
text("5 m", 176, 1334, 19, gold);
token("S", X(opening.x), Y(opening.z), red);
token("L", X(panels.gallery.x + 0.36), Y(panels.gallery.z), gold);
text("NOIR    /    0.16", 886, 1455, 16, gold, "end", "sans-serif", 2);
const center = 1153;
for (const [dest, title, y, control, what] of [
  [40, "Rooftop", 402, terminal, "Radio"],
  [-40, "Basement", 826, breaker, "Generator"],
]) {
  text(title, 966, y - 175, 35, ivory, "start", "Georgia,serif");
  text(
    dest > 0 ? "R   /   RIGHT LIFT" : "B   /   LEFT LIFT",
    1344,
    y - 177,
    16,
    blue,
    "end",
  );
  if (dest < 0) {
    const k = 15,
      cy = y + 73;
    rect(center - 7 * k, cy - 15 * k, 14 * k, 21 * k, "#26383e");
    envelope(dest, center, cy, k);
    for (const h of hiding.filter((q) => q.x < -25))
      token("H", center + (h.x + 40) * k, cy + h.z * k, mint);
    token("B", center, cy + 4.8 * k, blue);
    token("G", center, cy + control.z * k, gold);
    text("Boiler", center - 54, cy - 10 * k, 17);
    text("Workshop", center + 52, cy - 10 * k, 16);
    text("Generator", center, cy - 20, 17);
    continue;
  }
  const cy = y + 44;
  rect(center - 190, cy - 190, 380, 304, "#26383e");
  envelope(dest, center, cy, 19);
  token("R", center, cy + 90, blue);
  token("T", center, cy + control.z * 19, gold);
  text("Radio", center, cy - 42, 17);
  text("North catwalk", center, cy - 147, 16);
}
text("Reading the plan", 966, 1052, 33, ivory, "start", "Georgia,serif");
for (const [i, [key, n, c]] of [
  ["F", "Record  ·  collect three", gold],
  ["H", "Hiding place", mint],
  ["T", "Transmit at radio", gold],
  ["G", "Generator", gold],
  ["E", "Exit after transmission", mint],
  ["×", "Locked end", red],
  ["—", "Open north passage", mint],
  ["D", "Hinged door", gold],
  ["S", "Timed staff shutter", red],
  ["L", "Gallery light switch", gold],
].entries()) {
  const y = 1090 + i * 37;
  if (key === "—") line(970, y, 1000, y, c, 4);
  else if (key === "D")
    add(
      `<path d="M974 ${y + 13} q26 0 26 -26 h-26" stroke="${gold}" stroke-width="2" stroke-dasharray="4 3" fill="none"/>`,
    );
  else token(key, 985, y, c);
  text(n, 1022, y + 7, 21, ivory, "start");
}
text("Lifts return to reception.", 967, 1465, 19, blue, "start");
text(
  "Both routes connect Room 101 and Security.",
  70,
  1454,
  18,
  ivory,
  "start",
);
add("</svg>");
await writeFile("public/plan.svg", pieces.join("\n") + "\n");
