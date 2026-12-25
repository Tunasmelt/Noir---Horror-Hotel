import { useState } from "react";

export function RoomInvite({ code, hosted, canInvite }) {
  const [pass,setPass] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const local = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const url = location.origin + "/#" + code + (pass ? "." + pass : "");

  async function issue() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/access/invite", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({code})
      });
      if (!response.ok) throw Error();
      setPass((await response.json()).pass);
    } catch {
      setMessage("Couldn’t create a pass. Check that the room is open and try again.");
    } finally { setBusy(false); }
  }
  async function copy() {
    if (local && !hosted) {
      setMessage("This address only works on this computer. Share the host’s Wi-Fi address and room code.");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Invite link copied");
    } catch { setMessage("Select and copy the link above."); }
  }
  async function share() {
    try { await navigator.share({title:"NOIR · The Hollow Hotel",url}); }
    catch (error) { if (error.name !== "AbortError") await copy(); }
  }
  if (hosted && !canInvite) return <p>Ask the host for a guest link to invite more friends.</p>;
  return <section className="roomInvite" aria-label="Invite friends">
    {hosted && !pass && <>
      <button disabled={busy} onClick={issue}>Create guest link</button>
      <p>Friends can join this room without your private access key.</p>
    </>}
    {pass && <>
      <small>Guest pass</small>
      <strong>{pass}</strong>
      <p>Share privately · Valid for 10 minutes or 5 admissions. Stay in the lobby until friends join.</p>
    </>}
    {(!hosted || pass) && <>
      {(!local || hosted) && <input readOnly aria-label="Invite link" value={url} onFocus={e=>e.target.select()}/>}
      {local && hosted && <p>This address only works on this computer. Use the public game address for friends.</p>}
      <div>
        <button onClick={copy}>Copy invite link</button>
        {!local && navigator.share && <button onClick={share}>Share</button>}
      </div>
    </>}
    {pass && <button className="text" disabled={busy} onClick={issue}>Replace link and invalidate old pass</button>}
    {message && <p role="status">{message}</p>}
  </section>;
}
