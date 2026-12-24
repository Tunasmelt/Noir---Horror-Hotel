// Optional Linux x64 fallback for machines without Playwright's Chromium.
import chromium from "@sparticuz/chromium";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
const root=fileURLToPath(new URL("../../",import.meta.url));
const temp=await mkdtemp(join(tmpdir(),"noir-chrome-"));
try {
  process.env.TMPDIR=temp;
  const [command,...args]=process.argv.slice(2);
  if(!["test","capture"].includes(command))throw Error("Use test [Playwright options] or capture lobby|investigator|silencer");
  const entry=command==="test"?["node_modules/@playwright/test/cli.js","test"]:["tools/capture-release.mjs"];
  const child=spawn(process.execPath,[resolve(root,entry[0]),...entry.slice(1),...args],{
    cwd:root,stdio:"inherit",env:{...process.env,CHROMIUM_PATH:await chromium.executablePath()}
  });
  const [code]=await once(child,"exit");
  process.exitCode=code??1;
}finally{await rm(temp,{recursive:true,force:true});}
