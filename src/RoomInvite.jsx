import { useState } from "react";

export function RoomInvite({ code }) {
  const [message,setMessage] = useState("");
  const local = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const url = location.origin + "/#" + code;

  async function copy() {
    if (local) {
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
  return <section className="roomInvite" aria-label="Invite friends">
    {!local && <input readOnly aria-label="Invite link" value={url} onFocus={e=>e.target.select()}/>}
    <div>
      <button onClick={copy}>Copy invite link</button>
      {!local && navigator.share && <button onClick={share}>Share</button>}
    </div>
    <p>Anyone with the link or room code can join before the round starts.</p>
    {message && <p role="status">{message}</p>}
  </section>;
}
