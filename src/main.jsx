import { RoomInvite } from "./RoomInvite.jsx";
import {Settings} from "./Settings.jsx";
import { Report } from "./Report.jsx";
import { RoundDebrief } from "./RoundDebrief.jsx";
import { Plan } from "./Plan.jsx";
import { graphicsMode, setGraphics } from "./engine/quality.js";
import { useCallback, lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useRoom } from "./useRoom.js";
import "./styles.css";
import "./effects.css";
const Benchmark = lazy(() => import("./Benchmark.jsx"));
const Objects = lazy(() => import("./Objects.jsx"));
const Play = lazy(() => import("./Play.jsx")),
  Gallery = lazy(() => import("./Gallery.jsx"));
const generate = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32],
  ).join("");
function App() {
  const { room, error, join, leave, start, configureBots, session } = useRoom();
  const [record, setRecord] = useState(false),
    [report, setReport] = useState(null);
  const [screen, setScreen] = useState("home");
  const [botConfig,setBotConfig]=useState({side:"investigator",bots:5,difficulty:"normal"});
  const [botSetup,setBotSetup]=useState(false),[botRound,setBotRound]=useState(0);
  const [code, setCode] = useState(() =>
    location.hash
      .slice(1)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6),
  );
  const [copy, setCopy] = useState("");
  const [hosted, setHosted] = useState(null);
  const [guestCode,setGuestCode] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    const direct = /^#([A-Z0-9]{6})!$/.exec(location.hash);
    if (direct) {
      history.replaceState(null,"","#"+direct[1]);
      join(direct[1]);
    }
    fetch("/access/status", {cache:"no-store"}).then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) throw Error();
        setHosted(data.enabled === true);
        if (data.guestCode) {
          setGuestCode(data.guestCode);
          setCode(data.guestCode);
        }
        const link = /^#([A-Z0-9]{6})[.][A-Z2-9]{12}$/.exec(location.hash);
        if (link && (!data.guestCode || data.guestCode === link[1]))
          history.replaceState(null,"","#"+link[1]);
      }).catch(() => setCopy("Couldn’t check access. Reload to retry."));
  }, []);
  async function signOut() {
    setSigningOut(true);
    try {
      const res = await fetch("/access/logout", {method:"POST"});
      if (res.ok) { location.reload(); return; }
      setCopy("Sign-out failed. Try again.");
    } catch { setCopy("Sign-out failed. Try again."); }
    finally { setSigningOut(false); }
  }
  function back() {
    if (room) leave();
    setCopy("");
    setScreen("home");
  }
  const finishTest = useCallback((result) => {
    setReport(result);
    setScreen("home");
  }, []);
  if (screen === "benchmark")
    return (
      <Suspense fallback={<p className="message">Loading the gallery…</p>}>
        <Benchmark leave={back} finish={finishTest} />
      </Suspense>
    );
  if (screen === "plan") return <Plan back={back} />;
  if (screen !== "home" || room?.playing)
    return (
      <Suspense fallback={<p className="message">Loading the hotel…</p>}>
        {screen === "objects" ? (
          <Objects leave={back} />
        ) : screen === "gallery" ? (
          <Gallery leave={back} />
        ) : (
          <>
            <Play
              key={screen==="bots"?"bots-"+botRound:"play"}
              session={session}
              botConfig={screen==="bots"?botConfig:null}
              rematch={()=>setBotRound(n=>n+1)}
              leave={back}
              saveReport={record ? setReport : null}
            />
            {(room?.disconnected || room?.paused) && (
              <div role="status" className="message pause">
                {room.disconnected
                  ? "Reconnecting to hotel…"
                  : room.operatorPaused ? "Round paused · Host operator" : "Round paused · Waiting for a player"}
              </div>
            )}
          </>
        )}
      </Suspense>
    );
  return (
    <main className="lobby">
      <header>
        <span className="mark">◇</span> THE HOLLOW HOTEL
      </header>
      <section className="frontDesk">
        <h1>NOIR</h1>
        {room ? (
          <div className="waiting">
            <small>
              {room.connecting ? "Connecting…" : room.end || "Private room"}
            </small>
            <small>Room code</small>
            <h2>{room.code}</h2>
            {!room.connecting && <div className="seatStrip" aria-hidden="true">
              {Array.from({length:6},(_,i)=><i key={i} className={i<room.count?"human":room.fillBots?"ai":""}/>)}
            </div>}
            {!room.connecting && (
              <>
                <p role="status">
                  {room.count}/6 players ·{" "}
                  {room.count < 2 && !room.fillBots
                    ? "Waiting for a friend"
                    : room.host
                      ? "Ready to start"
                      : "Waiting for host"}
                </p>
                <RoundDebrief debrief={room.debrief} />
                {(room.host || room.fillBots) && <section className="botSetup roomBots" aria-label="Multiplayer bot settings">
                  {room.host ? <>
                    <label><span>Fill empty seats with bots</span><input type="checkbox" checked={room.fillBots} onChange={e=>configureBots(e.target.checked,room.difficulty)}/></label>
                    {room.fillBots && <label>AI difficulty<select aria-label="Multiplayer bot difficulty" value={room.difficulty} onChange={e=>configureBots(true,e.target.value)}>
                      <option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option>
                    </select></label>}
                  </> : null}
                  {room.fillBots && <p role="status">{room.count} human{room.count===1?"":"s"} + {6-room.count} AI · {room.difficulty} difficulty. Friends can join before the round starts.</p>}
                </section>}
                {room.startError && room.host && <p role="alert">{room.startError}</p>}
                {room.host && (
                  <button
                    className="gold"
                    disabled={room.count < 2 && !room.fillBots}
                    onClick={start}
                  >
                    Start round
                  </button>
                )}
                {room.count < 6 && hosted !== null && <RoomInvite key={room.code} code={room.code}
                  hosted={hosted} canInvite={room.host && !guestCode} />}
                {copy && <p role="status">{copy}</p>}
              </>
            )}
            <button className="text" onClick={back}>
              Leave room
            </button>
          </div>
        ) : (
          <>
            <p className="tag">
              One Silencer. Three missing files.
              <br />
              Get the evidence out before time runs out.
            </p>
            {guestCode ? <p>Guest access · Room {guestCode}. Sign out to use another pass or host a room.</p> :
            <button className="gold createRoom" onClick={() => join(generate(), true)}>
              Create private room <span>Up to 6 players</span>
            </button>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.length === 6) join(code);
              }}
            >
              <input
                aria-label="Room code"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck="false"
                readOnly={!!guestCode}
                value={code}
                onChange={(e) =>
                  setCode(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, 6),
                  )
                }
                placeholder="ROOM CODE"
              />
              <button disabled={code.length !== 6}>Join room</button>
            </form>
            {error && <p role="alert">{error}</p>}
            {hosted && <button className="text" disabled={signingOut} onClick={signOut}>Sign out</button>}
            {!room && copy && <p role="status">{copy}</p>}
            <button className="botEntry" onClick={()=>setBotSetup(v=>!v)} aria-expanded={botSetup}>
              Play with bots <span>Solo match</span>
            </button>
            {botSetup && <section className="botSetup" aria-label="Bot match setup">
              <label>Play as<select aria-label="Bot match role" value={botConfig.side} onChange={e=>setBotConfig(v=>({...v,side:e.target.value}))}>
                <option value="investigator">Investigator · Detective</option><option value="silencer">Silencer</option>
              </select></label>
              <label>AI players<select aria-label="Bot count" value={botConfig.bots} onChange={e=>setBotConfig(v=>({...v,bots:+e.target.value}))}>
                {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} bot{n===1?"":"s"} · {n+1} total players</option>)}
              </select></label>
              <label>Difficulty<select aria-label="Bot difficulty" value={botConfig.difficulty} onChange={e=>setBotConfig(v=>({...v,difficulty:e.target.value}))}>
                <option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option>
              </select></label>
              <button className="gold" onClick={()=>{setBotRound(n=>n+1);setScreen("bots");}}>Start bot match</button>
            </section>}
            <div className="extras">
              <button onClick={() => setScreen("practice")}>
                Solo practice
              </button>
              <button onClick={() => setScreen("gallery")}>View cast</button>
              <button onClick={() => setScreen("objects")}>Objects</button>
            </div>
            <div className="planTools">
              <Settings/>
              <label className="graphics">
                Graphics{" "}
                <select
                  aria-label="Graphics"
                  defaultValue={graphicsMode()}
                  onChange={(e) => setGraphics(e.target.value)}
                >
                  <option value="fast">Fast</option>
                  <option value="lite">Lite</option>
                  <option value="full">Full</option>
                </select>
              </label>
              <button className="planLink" onClick={() => setScreen("plan")}>
                Floor plan
              </button>
            </div>
          </>
        )}
        <label className="recordRun">
          <input
            type="checkbox"
            checked={record}
            onChange={(e) => setRecord(e.target.checked)}
          />
          Record local performance
        </label>
        {record && !room && (
          <button className="openReport" onClick={() => setScreen("benchmark")}>
            Run 60-second gallery test
          </button>
        )}
        <Report report={report} />
      </section>
      <details>
        <summary>How to play</summary>
        <p>
          Investigators gather three gold files, take the right lift at
          reception to the rooftop radio and transmit. Escape through the
          courtyard. The Silencer wins by stopping the majority from escaping
          within 15 minutes.
        </p>
        <p>
          WASD move · Shift sprint · C crouch · Q/R lean · E use · Space vault ·
          F light · Esc release mouse
        </p>
        <p>
          Face a turquoise battery and use it to refill your flashlight. Drag to
          look around. Hold E or Use to read a file, drag to rotate it, then release to stow. In multiplayer, click for mouse look. Enable reduced
          motion on your device to disable brief lighting flashes.
        </p>
      </details>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
