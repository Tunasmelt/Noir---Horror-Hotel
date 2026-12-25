import { randomBytes } from "node:crypto";

export function accessOptions(env=process.env) {
  const origin=env.NOIR_PUBLIC_ORIGIN;
  if (origin===undefined) return null;
  let url;
  try { url=new URL(origin); } catch {}
  if (!url || url.protocol!=="https:" || url.origin!==origin)
    throw Error("NOIR_PUBLIC_ORIGIN must be an exact HTTPS origin");
  return {origin};
}

// Anonymous browser continuity for reconnects. This is never an admin credential.
// No session table, sign-in, or player secret is needed to open the game.
const name = "__Host-noir-play";
function browserId(req) {
  const cookies = String(req.headers.cookie || "").split(";").map(s=>s.trim())
    .filter(s=>s.startsWith(name+"="));
  if (cookies.length !== 1) return null;
  const id = cookies[0].slice(name.length+1);
  return /^[a-f0-9]{64}$/.test(id) ? id : null;
}

export function createAccess({origin}) {
  const host = new URL(origin).host;
  const correctHost = req => String(req.headers.host||"").toLowerCase()===host;
  return {
    upgrade(req) {
      return correctHost(req) && req.headers.origin===origin ? browserId(req) : null;
    },
    mount(app) {
      app.use((req,res,next)=>{
        res.set("X-Content-Type-Options","nosniff");
        res.set("Referrer-Policy","no-referrer");
        if (!correctHost(req)) return res.sendStatus(421);
        next();
      });
      app.get(["/","/index.html"],(req,res,next)=>{
        res.set("Cache-Control","no-store");
        if (!browserId(req)) {
          const id = randomBytes(32).toString("hex");
          res.set("Set-Cookie",`${name}=${id}; Path=/; Secure; HttpOnly; SameSite=Lax`);
        }
        next();
      });
    }
  };
}
