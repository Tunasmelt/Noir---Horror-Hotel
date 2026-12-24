import {RoundDebrief} from "./RoundDebrief.jsx";
import {Settings} from "./Settings.jsx";
import {subscribe,settings,change,keyName} from "./settings.js";
import {useSyncExternalStore} from "react";
import { memos } from "./engine/inserts.js";
import { wardrobe } from "./engine/viewRig.js";
import { useRef, useState, useEffect } from "react";
import { views } from "./views.js";
import { run } from "./engine/runtime.js";
const buttons = {
  KeyA: "←",
  KeyW: "↑",
  KeyS: "↓",
  KeyD: "→",
  KeyF: "Light",
  KeyE: "Use",
  KeyQ: "Lean L",
  KeyR: "Lean R",
  ShiftLeft: "Run",
  KeyC: "Low",
  Space: "Vault",
};
export default function Play({ session, leave, saveReport, botConfig, rematch }) {
  const {muted,keys,touch,forcePad,touchOpacity,touchSize}=useSyncExternalStore(subscribe,settings);
  const audible=!muted, key=id=>keyName(keys[id]);
  const canvas = useRef(),
    game = useRef();
  const [stage, setStage] = useState("Preparing hands and flashlight…");
  const [hud, setHud] = useState(null),
    [error, setError] = useState("");
  const fail = (err) => {
    console.error(err);
    setError("Could not load the game. Check WebGL 2 and your connection.");
  };
  useEffect(() => {
    try {
      game.current = run(
        canvas.current,
        session,
        setHud,
        fail,
        setStage,
        saveReport,
        botConfig,
      );
    } catch (e) {
      fail(e);
    }
    return () => {
      game.current?.dispose();
      game.current = null;
    };
  }, [session, saveReport, botConfig]);
  const entered = !!hud;
  useEffect(() => {
    if (entered) canvas.current?.focus({ preventScroll: true });
  }, [entered]);
  const pickup = ["Collect record", "Take battery"].includes(hud?.hint);
  return (
    <main className={"game"+(hud?.examining?" inspecting":"")+(forcePad?" forcePad":"")} style={{"--padSize":touchSize/100,"--padOpacity":touchOpacity/100}}>
      <canvas
        style={{ visibility: hud && !error ? "visible" : "hidden" }}
        aria-label="Hollow Hotel"
        ref={canvas}
        tabIndex={-1}
      />
      <nav>
        {!session && !botConfig && !!hud && (
          <>
            <select
              aria-label="Practice location"
              onChange={(e) => game.current?.jump(+e.target.value)}
            >
              {views.map(([v], i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Practice hands"
              title="Practice hands"
              onChange={(e) => {
                game.current?.appearance(e.target.value);
                canvas.current.focus();
              }}
            >
              {Object.keys(wardrobe).map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
            <button onClick={() => game.current?.power()}>
              {hud?.dark ? "Restore" : "Blackout"}
            </button>
            {hud?.trial ? (
              <button onClick={() => game.current?.retry()}>Retry</button>
            ) : (
              <button onClick={() => game.current?.injure()}>
                {hud?.injury ? "Heal" : "Injury"}
              </button>
            )}
          </>
        )}
        <Settings game={game} canvas={canvas}/>
        <button
          aria-label="Game audio"
          aria-pressed={audible}
          onClick={() => {
            change({muted:audible});
          }}
        >
          {audible ? "Sound" : "Muted"}
        </button>
        <button onClick={leave}>Leave</button>
      </nav>
      {error ? (
        <p className="message" role="alert">
          {error}
        </p>
      ) : !hud ? (
        <section className="arrival" role="status" aria-live="polite">
          <small>THE HOLLOW HOTEL</small>
          <strong>{stage}</strong>
          <span aria-hidden="true" />
        </section>
      ) : (
        <>
          <aside>
            {hud.examining ? (
              <div className="lampReadout">Light {hud.light ? "on" : "off"} · {hud.battery}%</div>
            ) : <>
            <small>
              {session || botConfig ? hud.role : "Practice"}　/　{hud.room}{hud.roomBots>0?" · "+hud.roomBots+" AI":""}
            </small>
            <strong>
              {hud.objective}
              {!hud.trial && " · " + hud.count + "/3"}
            </strong>
            <div>
              {(session || botConfig) &&
                Math.floor(hud.time / 60) +
                  ":" +
                  String(hud.time % 60).padStart(2, "0") +
                  "　"}
              Stamina {hud.energy}%　Light {hud.light ? "on" : "off"}{" "}
              <span className={hud.battery <= 15 ? "reserve" : ""}>
                {" "}
                · {hud.battery ? hud.battery + "%" : "Empty"}
              </span>
              {hud.injury > 0 && " · Injured " + hud.injury + "s"}
            </div>
            <div className={"endurance" + (hud.tired ? " tired" : "")}>
              <span
                role="meter"
                aria-label="Stamina"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={hud.energy}
              >
                <i style={{ width: hud.energy + "%" }} />
              </span>
              {hud.tired ? "Winded · recover to 30%" : hud.effort}
            </div>
            {hud.stats && <small data-testid="frame-stats">{hud.stats}</small>}
            </>}
          </aside>
          <div className="reticle" aria-hidden="true">
            {hud.examining ? "" : "·"}
          </div>
          {(hud.machine || hud.bell || hud.alarm || hud.passage) && (
            <div role="status" className="bellCue">
              {[
                hud.bell && "♪ Reception bell",
                hud.alarm && "♪ Kitchen timer",
                hud.machine,
                hud.passage,
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          )}
          <footer>
            {hud.examining ? (
              <strong role="status" className="inspectHint">
                <span className="itemText">
                  {hud.memo != null
                    ? memos[hud.memo].join(" ")
                    : "Restores up to 60 points of charge."}
                </span>
                {hud.examining === "record" ? "Guest record" : "Battery"} · Drag
                to turn · Release to stow
              </strong>
            ) : hud.hint ? (
              <strong>
                {hud.trial || hud.notification
                  ? ""
                  : hud.hint === "Vault"
                    ? key("Space")+" · "
                    : ["Captured", "Escaped"].some((x) =>
                          hud.hint.startsWith(x),
                        )
                      ? ""
                      : key("KeyE")+" · "}
                {hud.hint}
                {pickup ? " · Hold to inspect" : ""}
              </strong>
            ) : (
              <span className="help">
                {["KeyW","KeyA","KeyS","KeyD"].map(key).join("")} move　 {key("ShiftLeft")} run　 {key("KeyC")} low　 {key("KeyQ")} / {key("KeyR")} lean　 {key("KeyF")} light　 {key("KeyE")} use
              </span>
            )}
          </footer>
          {hud.botResult && (
            <section className="botEnd" role="dialog" aria-label="Bot match result">
              <RoundDebrief debrief={hud.botResult}/>
              <button className="gold" onClick={rematch}>Play again</button>
              <button onClick={leave}>Return to lobby</button>
            </section>
          )}
          <div className="pad" hidden={!!hud.botResult}>
            {touch.map((code) => (
              <button
                key={code}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  game.current.input.touch(code,e.pointerId);
                }}
                onPointerUp={e => game.current?.input.lift(code,e.pointerId)}
                onPointerCancel={e => game.current?.input.lift(code,e.pointerId)}
                onLostPointerCapture={e => game.current?.input.lift(code,e.pointerId)}
              >
                {buttons[code]}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
