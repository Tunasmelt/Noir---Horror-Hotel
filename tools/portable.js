// Run after the Vite build. Ship the production server with its JS dependencies.
import { build } from "esbuild";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const result = await build({
  entryPoints: ["server/index.js"], outfile: "play.mjs", bundle: true,
  platform: "node", target: "node22", format: "esm", metafile: true,
  external: ["vite", "bufferutil", "utf-8-validate"],
  define: { "process.env.NODE_ENV": '"production"' },
  banner: { js: `import { networkInterfaces as noirInterfaces } from "node:os";
import { createRequire as noirRequire } from "node:module";
import { fileURLToPath as noirPath } from "node:url";
const require = noirRequire(import.meta.url);
process.chdir(noirPath(new URL(".", import.meta.url)));
let noirAddresses = [];
try { noirAddresses = Object.values(noirInterfaces()).flat(); }
catch { console.log("For Wi-Fi play, check the host IPv4 address in network settings."); }
for (const address of noirAddresses) {
  if (!address.internal && address.family === "IPv4" &&
      /^(10[.]|192[.]168[.]|172[.](1[6-9]|2[0-9]|3[01])[.])/.test(address.address))
    console.log("Local network option  http://" + address.address + ":" + (process.env.PORT || 3000));
}
if (process.argv.includes("--dev")) throw Error("Use npm run dev in the source project");` }
});
const packages = new Set(["node_modules/three","node_modules/react","node_modules/react-dom","node_modules/scheduler"]);
for (const path of Object.keys(result.metafile.inputs)) {
  const match = path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (match) packages.add(match[1]);
}
let text = "";
for (const dir of [...packages].sort()) {
  const { name, version, license } = JSON.parse(readFileSync(dir+"/package.json"));
  text += "\n"+name+" "+version+" ("+license+")\n";
  for (const file of readdirSync(dir).filter(f=>/^(licen[sc]e|notice|copying)/i.test(f)))
    text += readFileSync(dir+"/"+file, "utf8")+"\n";
}
writeFileSync("THIRD-PARTY.txt",text);
