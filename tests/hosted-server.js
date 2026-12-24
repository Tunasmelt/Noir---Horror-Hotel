// Playwright-only server: ephemeral self-signed loopback certificate.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const temp=mkdtempSync(join(tmpdir(),"noir-browser-tls-"));
const cert=join(temp,"cert.pem"), key=join(temp,"key.pem");
const port=process.env.PORT||"3221";
try {
  execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",key,"-out",cert,
    "-days","1","-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{stdio:"ignore"});
} catch(error) {
  rmSync(temp,{recursive:true,force:true});throw error;
}
const child=spawn(process.execPath,["server/index.js"],{stdio:"inherit",env:{...process.env,
  PORT:port,NOIR_PUBLIC_ORIGIN:"https://127.0.0.1:"+port,
  NOIR_ACCESS_KEY:"synthetic-browser-test-only-1234567890123456",
  NOIR_ADMIN_PASSWORD:"synthetic-operator-test-only-9876543210987654",
  NOIR_TLS_CERT_FILE:cert,NOIR_TLS_KEY_FILE:key,NOIR_BIND_HOST:"127.0.0.1"}});
child.once("exit",code=>{rmSync(temp,{recursive:true,force:true});process.exit(code??1);});
for(const sig of ["SIGINT","SIGTERM"])process.on(sig,()=>child.kill("SIGTERM"));
