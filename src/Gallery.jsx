import {motionPreference} from "./settings.js";
import { liteMode } from "./engine/quality.js";
import { durations } from "../shared/gestures.js";
import { contactShadow } from "./engine/shadow.js";
import { useState, useEffect, useRef } from "react";
import * as T from "three";
import { actor, roles } from "./engine/actors.js";
import { disposeScene } from "./engine/dispose.js";
const names = [...roles.slice(1), roles[0]];
const clips = [
  "Idle",
  "Walk",
  "Sprint",
  "Crouch",
  "Sneak",
  "Limp",
  "Crawl",
  "Captured",
  "Reach",
  "Alarm",
  "Wince",
  "Exhale",
  "Collect",
  "Assist",
];
export default function Gallery({ leave }) {
  const pointerX = useRef(),
    canvas = useRef(),
    settings = useRef({
      mode: "Idle",
      index: innerWidth < 700 ? 1 : 0,
      angle: -0.17,
      rig: false,
      portrait: false,
    });
  const [view, setView] = useState(settings.current),
    [message, setMessage] = useState("Loading characters…");
  function change(next) {
    settings.current = { ...settings.current, ...next };
    setView(settings.current);
  }
  useEffect(() => {
    const lite = liteMode(),
      reduced = motionPreference();
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera();
    let renderer,
      frame,
      closed = false;
    try {
      renderer = new T.WebGLRenderer({
        canvas: canvas.current,
        antialias: !lite,
      });
    } catch {
      setMessage("WebGL 2 is required.");
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1 : 1.5));
    cam.position.set(0, 1.03, 7);
    scene.background = new T.Color(0x211f22);
    const floor = new T.Mesh(
      new T.PlaneGeometry(90, 65),
      new T.MeshStandardMaterial({ color: 0x373238, roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.006;
    scene.add(floor);
    for (const [x, y, z, c] of [
      [3, 4, 5, 0xffe8cf],
      [-4, 3, -3, 0xffc585],
      [-3, 1, 3, 0xc1d5ff],
    ]) {
      const l = new T.DirectionalLight(c, z < 0 ? 3.6 : x > 0 ? 2.5 : 0.66);
      l.position.set(x, y, z);
      scene.add(l);
    }
    let last = performance.now();
    function size() {
      renderer.setSize(innerWidth, innerHeight);
    }
    size();
    window.addEventListener("resize", size);
    Promise.all(
      names.map(async (name) => {
        const model = await actor(name);
        if (closed) disposeScene(model.scene);
        else {
          model.rig = new T.SkeletonHelper(model.scene);
          model.rig.material.depthTest = false;
          model.rig.material.transparent = true;
          model.rig.renderOrder = 8;
          model.rig.setColors(new T.Color(0xffb349), new T.Color(0xffffed));
          model.shadow = contactShadow();
          model.shadow.rotation.x = -Math.PI / 2;
          scene.add(model.scene, model.shadow, model.rig);
        }
        return model;
      }),
    )
      .then((cast) => {
        if (closed) return;
        setMessage("");
        function animate(t) {
          const { index, angle, mode, rig, portrait } = settings.current;
          const aspect = innerWidth / innerHeight,
            w =
              portrait && index
                ? Math.max(0.56, 0.83 * aspect)
                : Math.max(index ? 1.56 : 7.76, (index ? 3.35 : 3.89) * aspect);
          Object.assign(cam, {
            left: -w / 2,
            right: w / 2,
            top: w / aspect / 2,
            bottom: -w / aspect / 2,
          });
          cam.updateProjectionMatrix();
          cast.forEach((a, i) => {
            a.scene.visible = !index || index === i + 1;
            a.rig.visible = rig && a.scene.visible;
            a.shadow.visible = a.scene.visible && !(portrait && index);
            if (!a.scene.visible) return;
            a.scene.position.x = index ? 0 : ((i - 2.5) * w) / 6;
            a.shadow.position.x = a.scene.position.x;
            a.scene.rotation.y = angle;
            const expression = ["Alarm", "Wince", "Exhale"].includes(mode);
            const kind = {
              Reach: "press",
              Collect: "collect",
              Assist: "assist",
            }[mode];
            const reach = !!kind;
            const demo = reach
              ? {
                  gesture: {
                    kind,
                    remaining: durations[kind] * (1 - (t % 2100) / 2100),
                    target: a.scene.localToWorld(
                      new T.Vector3(0.09, 1.27, 0.53),
                    ),
                  },
                }
              : expression
                ? { expression: mode }
                : undefined;
            a.play(
              reach || expression ? "Idle" : mode,
              Math.min(0.1, (t - last) / 1000),
              demo,
              index ? cam.position : undefined,
              reduced.matches,
            );
          });
          const focus =
            portrait && index
              ? cast[index - 1].scene
                  .getObjectByName("Head")
                  .getWorldPosition(new T.Vector3())
              : new T.Vector3(0, 1.015, 0);
          cam.position.set(focus.x, focus.y + 0.13, 6);
          cam.lookAt(focus);
          last = t;
          renderer.render(scene, cam);
          frame = requestAnimationFrame(animate);
        }
        frame = requestAnimationFrame(animate);
      })
      .catch(() => {
        if (!closed)
          setMessage(
            "A character could not be loaded. Return to the lobby and retry.",
          );
      });
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);

      disposeScene(scene);
      renderer.dispose();
    };
  }, []);
  return (
    <main className="cast">
      <canvas
        aria-label="Character preview"
        ref={canvas}
        onPointerDown={(e) => {
          pointerX.current = e.clientX;
          e.target.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.target.hasPointerCapture(e.pointerId)) {
            settings.current.angle += (e.clientX - pointerX.current) * 0.01;
            pointerX.current = e.clientX;
          }
        }}
      />
      <nav>
        <select
          aria-label="Character"
          value={view.index}
          onChange={(e) => change({ index: +e.target.value, portrait: false })}
        >
          <option value="0">Full cast</option>
          {names.map((n, i) => (
            <option value={i + 1} key={n}>
              {n}
            </option>
          ))}
        </select>
        <button
          aria-pressed={view.rig}
          onClick={() => change({ rig: !view.rig })}
        >
          Skeleton
        </button>
        <button
          aria-pressed={view.portrait}
          onClick={() =>
            change({ index: view.index || 1, portrait: !view.portrait })
          }
        >
          {view.portrait ? "Full body" : "Close-up"}
        </button>
        <button onClick={leave}>Back to lobby</button>
      </nav>
      <div className="castTitle">
        <small>NOIR　/　CAST</small>
        <p>Drag to rotate　·　55 joints · {liteMode() ? "Lite" : "Full"}</p>
      </div>
      {message ? (
        <p className="message">{message}</p>
      ) : (
        <>
          {!view.index && (
            <div className="names">
              {names.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          )}
          <div className="clips">
            {clips.map((mode) => (
              <button
                aria-pressed={view.mode === mode}
                key={mode}
                onClick={() => change({ mode })}
              >
                {mode}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
