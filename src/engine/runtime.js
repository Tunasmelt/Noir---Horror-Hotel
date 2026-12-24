import { createBotMatch } from "../../shared/bots.js";
import { BUILD_VERSION } from "../buildVersion.js";
import {settings,motionPreference} from "../settings.js";
import { outcome } from "./outcome.js";
import { profile } from "./profile.js";
import { liteMode,drawClock } from "./quality.js";
import { objective } from "../objective.js";
import { machines, equipment } from "../../shared/serviceWing.js";
import { opening } from "../../shared/foyer.js";
import { partnerDrill } from "../../shared/drills.js";
import { lit } from "../../shared/battery.js";
import { timerRinging } from "./noises.js";
import { dist } from "../../shared/world.js";
import { pantry } from "../../shared/fixtures.js";
import { bellMix } from "../../shared/bell.js";
import { inspection } from "./inspection.js";
import { chaseState, chaseStep, chaseHud } from "../../shared/chase.js";
import { prediction, previewLamp } from "../../shared/prediction.js";
import { sound } from "./sound.js";
import { createScene } from "./scene.js";
import { controls } from "./controls.js";
import { views } from "../views.js";
import { start, action, resolve } from "../../shared/match.js";
import { move } from "../../shared/movement.js";
import { place } from "../../shared/world.js";
import { vaultReady } from "../../shared/vault.js";

export function run(
  canvas,
  session,
  publish,
  fail,
  stage = () => {},
  saveReport,
  botConfig,
) {
  const online = !!session, botMode = !online && !!botConfig;
  const match = online || botMode;
  const bot = botMode ? createBotMatch(botConfig) : null;
  let pendingBotUse=false,pendingBotVault=false,botTime=0;
  const quality = liteMode() ? "Lite" : "Full";
  const meter = saveReport ? profile() : null;
  const world = createScene(canvas, match, fail, undefined, !!meter);
  const audio = sound();
  let s,
    p,
    frame,
    timer,
    last = performance.now(),
    previous = "",
    disposed = false;
  if (meter) {
    document.addEventListener("visibilitychange", meter.interrupt);
    if (online) session.meter = meter;
  }
  const predict = prediction();
  const examine = inspection(),
    reduced = motionPreference();
  let epoch = session?.epoch;
  const paused = () => session.disconnected || session.data.paused;
  function receive() {
    if (paused() || session.epoch !== epoch) {
      meter?.interrupt();
      predict.clear();
      examine.reset();
      audio.resetSteps();
      epoch = session.epoch;
    }
    const { s: state, id } = session.data;
    s = state;
    p = s?.players.find((q) => q.id === id);
    return p && !s.end;
  }
  if (online) receive();
  else if(botMode){ s=bot.state;p=bot.human; }
  else {
    s = start([0, 1]);
    s.players = [(p = s.players[1])];
    s.nextFault = -1;
  }
  const input = controls(canvas, match, p?.yaw || 0);
  let practice, best, drill, savedHands;
  const trialIndex = views.findIndex(([name]) => name === "Chase trial");
  function jump(i) {
    examine.reset();
    audio.resetSteps();
    const [, x, z, a, b, preview = false] = views[i];
    if (drill) {
      const appearance = p.appearance;
      s = drill;
      drill = null;
      p = s.players[0];
      p.appearance = savedHands ?? appearance;
      savedHands = undefined;
    }
    if (i === trialIndex) {
      if (!s.trial) practice = s;
      s = chaseState(p.appearance, best);
      p = s.players[1];
      input.reset(a, b);
      canvas.focus();
      return;
    }
    if (s.trial) {
      const look = p.appearance;
      s = practice;
      p = s.players[0];
      p.appearance = look;
    }
    // Never let the training transmission grant records to a real run.
    const area = views[i][0];
    if (area === "Capture practice" || area === "Rescue practice") {
      drill = s;
      savedHands = p.appearance || p.role;
      s = partnerDrill(area === "Capture practice", savedHands);
      p = s.players[0];
    }
    if (
      [
        "Night watch",
        "Generator restart",
        "Radio test",
        "West exit",
        "East exit",
        "Emergency route",
      ].includes(area)
    ) {
      drill = s;
      s = structuredClone(s);
      p = s.players[0];
      s.dark =
        area === "Generator restart" || area === "Emergency route" ? 40 : 0;
      if (area === "West exit" || area === "East exit") {
        s.found = [0, 1, 2];
        s.sent = true;
        s.gateAge = 1.35;
      }
      if (area === "Radio test") {
        s.found = [0, 1, 2];
        s.sent = false;
      }
      if (area === "Night watch" && !s.found.includes(2)) s.found = [2];
    }
    if (views[i][0] === "Battery practice") {
      p.battery = 12;
      s.taken = s.taken.filter((id) => !id.startsWith("gallery-corridor-cell"));
    }
    Object.assign(p, {
      x,
      z,
      preview,
      boost: 0,
      energy: 100,
      recovery: 0,
      tired: false,
      camera: false,
      hidden: null,
      cover: null,
      vault: null,
      impact: 0,
      queuedVault: undefined,
      out: false,
      gesture: null,
      note: null,
      noteTime: undefined,
    });
    delete s.end;
    s.time = 900;
    s.practiceClock = !s.trial;
    input.reset(a, b);
    canvas.focus();
  }
  if (!match) jump(0);
  let sentOn;
  const started = performance.now();
  function launch(now) {
    if (disposed) return;
    if (online) {
      if (!receive()) return;
      const loading = session.data.loading;
      if (loading || paused() || session.socket.readyState !== 1) {
        if (
          loading &&
          session.socket.readyState === 1 &&
          sentOn !== session.socket
        ) {
          session.socket.send(JSON.stringify({ ready: loading.round }));
          sentOn = session.socket;
        }
        if (loading)
          stage(
            loading.seconds
              ? "Round starts in " + loading.seconds
              : "Players ready · " + loading.ready + " / " + session.data.count,
          );
        frame = requestAnimationFrame(launch);
        return;
      }
    }
    input.start();
    last = now;
    if (online)
      timer = setInterval(() => {
        if (session.socket.readyState === 1 && receive() && !paused()) {
          const packet = predict.record(input.read(0.04));
          if (meter && !document.hidden)
            meter.send(packet.seq, performance.now());
          session.socket.send(JSON.stringify(packet));
        }
      }, 40);
    step(now);
  }
  // Load the local rig and occupied remote roles together. Draw the hidden
  // scene once so the server waits for shader compilation too.
  world
    .prepare(s, p)
    .then((ok) => {
      if (disposed || !ok) return;
      stage("Preparing the first frame…");
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        try {
          world.render(s, p, ...input.look());
          canvas.dataset.preparedMs = String(
            Math.round(performance.now() - started),
          );
          if (!canvas.dataset.rig) throw Error("Missing initial hand pass");
          frame = requestAnimationFrame(launch);
        } catch (e) {
          fail(e);
        }
      });
    })
    .catch((e) => {
      if (!disposed) fail(e);
    });
  const shouldDraw=drawClock();
  function step(now) {
    if (disposed) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.1, elapsed);
    last = now;
    if (online && !receive()) return;
    // A paused match has no new poses. Keep the existing frame and let
    // the browser spend its time on the reconnect handshake.
    if (online && (paused() || session.socket.readyState !== 1)) {
      frame = requestAnimationFrame(step);
      return;
    }
    if (!online && !s.end) {
      const k = input.read(dt);
      if (botMode) {
        pendingBotUse ||= k.use;pendingBotVault ||= k.vault;
        // Let local rounds keep real time through 100–240 ms frames.
        // Bound catch-up to six steps after a stall or tab suspension.
        botTime += Math.min(.24, elapsed);
        // Fixed 25 Hz, same rules as a private room. Queued button presses
        // survive frames shorter than a simulation tick and execute only once.
        while(botTime>=.04&&!s.end){
          bot.tick({...k,use:pendingBotUse,vault:pendingBotVault},.04);
          pendingBotUse=pendingBotVault=false;
          botTime-=.04;
        }
      } else if (
        s.drill &&
        k.use &&
        p.actionSeq &&
        !p.gesture &&
        s.players[1].caught === p.hunter
      )
        jump(views.findIndex(([v]) => v === s.drill + " practice"));
      else if (s.trial?.result && k.use) jump(trialIndex);
      else if (s.trial) {
        for (let t = dt; t > 1e-8; t -= 0.02) {
          chaseStep(s, k, Math.min(t, 0.02));
          k.vault = false;
        }
        best = s.trial.best;
      } else {
        for (let t = dt; t > 1e-8; t -= 0.02) {
          move(s, p, k, Math.min(t, 0.02));
          k.vault = false;
        }
        if (k.use) action(s, p)?.[1]();
        // Keep practice untimed while still advancing hotel events and gestures.
        s.time = 900;
        resolve(s, dt);
      }
    }
    let current = online ? session.history.read(now, s, p.id) : s;
    let view = p;
    if (online && !paused()) {
      view = previewLamp(
        predict.read(s, p, session.data.ack),
        input.pendingLight,
      );
      if (view !== p)
        current = {
          ...current,
          players: current.players.map((q) => (q.id === view.id ? view : q)),
        };
    }
    audio.update(current, view, input.look()[0]);
    const holding=input.holding();
    const item = examine.step(s, p, holding, dt, reduced.matches);
    input.inspect(item, dt, reduced.matches);
    const drawn=shouldDraw(now,settings().cap);
    if(drawn)world.render(
      current,
      view,
      ...input.look(),
      item,
      !!meter && !document.hidden,
      holding,
    );
    document.body.classList.toggle("watch", !!p.camera);
    const assist = p.gesture?.kind === "assist";
    const partnerStatus = assist
      ? p.gesture.committed
        ? p.hunter
          ? "Captured"
          : "Rescued"
        : p.hunter
          ? "Reaching"
          : "Helping"
      : undefined;
    const exerciseDone =
      s.drill && p.actionSeq && !assist && s.players[1].caught === p.hunter;
    const hud = {
      stats: world.stats(),
      machine: machines
        .filter(
          (id) => current[id] && !view.out && dist(view, equipment[id]) < 14,
        )
        .map(
          (id) =>
            "♪ " + equipment[id].name + " · " + Math.ceil(current[id]) + " s",
        )
        .join(" · "),
      alarm: timerRinging(current) && !view.out && dist(view, pantry) <= 18,
      bell: !!bellMix(current, view, input.look()[0]),
      room: p.preview
        ? "Lighting test"
        : p.camera === "linen"
          ? "Linen CCTV"
          : p.camera
            ? "Corridor CCTV"
            : place(p),
      role: p.role,
      roomBots: online?s.players.filter(q=>q.bot).length:0,
      count: s.found.length,
      light: lit(view),
      injury: Math.ceil(p.injured || 0),
      dark: s.dark > 0,
      energy: Math.floor(p.energy),
      battery: Math.ceil(p.battery),
      tired: !!p.tired,
      effort: p.tired
        ? "Winded"
        : p.motion === "Sprint"
          ? "Sprinting"
          : p.energy < 100 && !p.recovery && !p.vault
            ? "Recovering"
            : "",
      time: Math.ceil(s.time),
      objective: s.end&&botMode?s.end:objective(s,p),
      botResult: botMode&&s.end?{schema:"noir-round-v1",mode:"bots",build:BUILD_VERSION,players:s.players.length,round:outcome(s)}:null,
      examining: item?.active ? item.kind : null,
      memo: item?.active ? item.gesture.record : null,
      passage:
        s.shutter &&
        Math.hypot(p.x - opening.x, p.z - opening.z) < 3.9 &&
        s.shutter.remaining > 0
          ? s.shutter.waiting
            ? "Shutter waiting · Clear doorway"
            : "Staff shutter · " + Math.ceil(s.shutter.remaining) + " s"
          : null,
      notification:
        !!p.cover ||
        !!partnerStatus ||
        !!exerciseDone ||
        (!!p.note && !p.caught && !p.out && !s.end),
      hint:
        (p.cover
          ? p.cover.entering
            ? "Taking cover"
            : "Leaving cover"
          : null) ||
        partnerStatus ||
        (exerciseDone ? s.drill + " complete · E to retry" : null) ||
        (s.end
          ? botMode ? "Round complete" : "Escaped · Choose a location to continue"
          : p.caught
            ? "Captured · Await rescue"
            : p.out
              ? "Escaped"
              : p.note || (vaultReady(s, p) ? "Vault" : action(s, p)?.[0])),
    };
    if (s.trial)
      Object.assign(hud, chaseHud(s), { trial: true, room: "Chase trial" });
    if (drawn && meter && !document.hidden)
      meter.frame(now, hud.room, canvas.width, canvas.height, world.workload);
    const key = JSON.stringify(hud);
    if (key !== previous) {
      previous = key;
      publish(hud);
    }
    if(botMode&&s.end){input.block(true);if(document.pointerLockElement===canvas)document.exitPointerLock?.();return;}
    frame = requestAnimationFrame(step);
  }
  return {
    input,
    audio,
    jump,
    appearance(role) {
      if (!match) p.appearance = role;
    },
    retry() {
      if (s.trial) jump(trialIndex);
    },
    injure() {
      if (!p.vault) p.injured = p.injured ? 0 : 20;
    },
    power() {
      s.dark = s.dark ? 0 : 40;
      p.camera = false;
    },
    dispose() {
      disposed = true;
      if (meter) {
        document.removeEventListener("visibilitychange", meter.interrupt);
        if (online) delete session.meter;
        const report = meter.read();
        if (report.frames.samples)
          saveReport({
            ...report,
            version: BUILD_VERSION,
            gpu: world.gpu.read(),
            round: online ? outcome(session.data.s || s) : botMode ? outcome(s) : undefined,
            quality,
            mode: online ? "Private room" : botMode ? "Bots" : "Practice",
            role: p?.role,
            seats: match ? s.players.length : 1,
            preparedMs: Number(canvas.dataset.preparedMs),
          });
      }
      cancelAnimationFrame(frame);
      clearInterval(timer);
      input.dispose();
      world.dispose();
      audio.dispose();
      document.body.classList.remove("watch");
    },
  };
}
