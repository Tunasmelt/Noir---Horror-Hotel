import { nearFirst, skipUnlit } from "./renderWork.js";
import { fastRender } from "./fastRender.js";
import {settings,subscribe,motionPreference} from "../settings.js";
import { exertion } from "./exertion.js";
import { crawlView } from "./crawl.js";
import { assistView, assistPoints, incomingGrip } from "./firstAssist.js";
import { vaultView, vaultHands } from "./firstVault.js";
import { closeLight } from "./closeLight.js";
import { gpuTimer } from "./gpuTimer.js";
import { actorBounds } from "./actorBounds.js";
import { sameLevel } from "../../shared/levels.js";
import { coverPose } from "../../shared/cover.js";
import { collapse } from "../../shared/partner.js";
import { handoff } from "./handoff.js";
import { observerLight } from "./observerLight.js";
import { handling } from "./handling.js";
import { fieldLamp } from "./fieldLamp.js";
import { localBody } from "./body.js";
import { setContact } from "./grip.js";
import { interactionClearance } from "./interactionClearance.js";
import { pickupPresentation } from "./pickupPresentation.js";
import { rehearsal } from "./rehearsal.js";
import { aimPoint } from "../../shared/props.js";
import { liteMode, graphicsMode, frameBudget } from "./quality.js";
import { attention } from "./face.js";
import { footShadows } from "./shadow.js";
import { flashlight } from "./flashlight.js";
import { disposeScene } from "./dispose.js";
import { floorBrace, searchContact, searchView } from "./firstCover.js";
import { conceal } from "../../shared/conceal.js";
import { arc, vaultPose } from "../../shared/vault.js";
import { leanView, safeLampOrigin, lampMount } from "./posture.js";
import { lean } from "../../shared/lean.js";
import { viewMotion } from "./viewMotion.js";
import { gait } from "../../shared/gait.js";
import { hands } from "./hands.js";
import { actor, observedPose } from "./actors.js";
import * as T from "three";
import { distanceDetail } from "./distanceDetail.js";
import { hotel } from "./hotel.js";
export function createScene(
  canvas,
  online,
  fail,
  inspect,
  record = false,
  fixed = false,
) {
  let disposed = false;
  const lite = liteMode();
  const peekView = leanView(),
    tuck = handling(),
    aim = flashlight(),
    step = gait(),
    transition = viewMotion(),
    exert = exertion(),
    shelter = conceal(),
    search = searchView(),
    helping = assistView(),
    crawlingHands = crawlView(),
    reduced = motionPreference();
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(75, 1, 0.05, 55),
    renderer = new T.WebGLRenderer({ canvas, antialias: !lite });

  const fast = graphicsMode()==="fast" ? fastRender(renderer) : null;
  // Count shadow, hotel and view-model passes as one submitted frame.
  if (record) renderer.info.autoReset = false;
  let gpu = record ? gpuTimer(renderer.getContext()) : null;
  const budget = frameBudget(true);
  const diagnostics =
    record || new URLSearchParams(location.search).get("stats") === "1";
  function resize() {
    const limit = fast ? 400 : lite ? 1000 : !fixed && settings().adaptive ? 1920 : Infinity;
    const base = Math.min(1, limit / Math.max(innerWidth, innerHeight));
    const scale = fixed ? 1 : Math.min(settings().resolution / 100,
      settings().adaptive ? budget.scale : 1);
    renderer.setPixelRatio(base * scale);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  const resetSize = () => {
    budget.reset();
    resize();
  };
  if (!fixed) window.addEventListener("resize", resetSize);
  document.addEventListener("visibilitychange", budget.reset);
  const unsubscribe=subscribe((v,old)=>{
    if (v.cap !== old.cap) budget.reset();
    if(!fixed && (v.resolution!==old.resolution || v.adaptive!==old.adaptive)) resetSize();
  });
  const lightVolumes = new WeakSet();
  const update = hotel(scene, camera, renderer, lite, fast ? null : lightVolumes);
  if(!lite){
    renderer.setOpaqueSort(nearFirst);
    skipUnlit(scene);
  }
  const drawHands = hands(renderer, fail, lite);
  const localRig = localBody(scene, lite, fail);
  const cast = new Map();
  // Only tighten shadow passes. Leave camera silhouettes unchanged.
  function trackShadow(light) {
    if (light.castShadow && light.shadow)
      lightVolumes.add(light.shadow.getFrustum());
  }
  scene.traverse(trackShadow);

  scene.onBeforeRender = () => {
    for (const a of cast.values()) if (a.scene.visible) a.bounds?.();
  };
  const carry = handoff();
  let spill;
  const pending = new Map();
  let simplifier;
  function detailTool() {
    if (fixed && !fast) return;
    return simplifier ??= import("three/addons/libs/meshopt_simplifier.module.js")
      .then(async ({MeshoptSimplifier: tool}) => {
        if (!tool.supported) return;
        await tool.ready;
        return tool;
      }).catch(() => undefined);
  }
  function requestActor(role) {
    if (pending.has(role)) return pending.get(role);
    const task = Promise.all([actor(role), detailTool()])
      .then(([a, tool]) => {
        if (disposed) return disposeScene(a.scene);
        a.scene.visible = false;
        closeLight(a.scene);
        a.showLamp = fieldLamp(a.scene);
        a.observe = observedPose(a, a.showLamp.reset);
        if (!fast) {
          if(!lite)skipUnlit(a.scene);
          a.bounds = actorBounds(a.scene, lightVolumes);
        }
        a.feet = footShadows(a.scene);
        if (tool && !fast) a.detail = distanceDetail(a.scene, tool, !lite);
        a.shadow = a.feet.group;
        a.shadow.visible = false;
        scene.add(a.scene, a.shadow);
        cast.set(role, a);
        return true;
      })
      .catch((err) => {
        if (!disposed) fail(err);
      });
    pending.set(role, task);
    return task;
  }
  async function prepare(s, p) {
    const jobs = [drawHands.ready(p.appearance || p.role)];
    if (online)
      for (const other of s.players)
        if (other.id !== p.id) jobs.push(requestActor(other.role));
    if(fast)fast.setup(await detailTool());
    const ready = await Promise.all(jobs);
    if (disposed || !ready.every(Boolean)) return false;
    budget.reset();
    last = performance.now();
    return true;
  }
  const pickupsView = pickupPresentation();
  let rehearsalTime = 0,
    last = performance.now();
  function render(s, p, yaw, pitch, item, measure = false, holding = false) {
    if ((online || s.drill) && !spill) {
      spill = observerLight(
        scene,
        lite ? 1 : Math.max(1, s.players.length - 1),
        lite,
      );
      scene.traverse(trackShadow);
    }
    const t = performance.now(),
      dt = Math.min(0.1, (t - last) / 1000);
    if (
      !fixed &&
      (settings().adaptive || diagnostics || settings().stats) &&
      !document.hidden &&
      budget.sample(t - last, settings().cap) && settings().adaptive
    )
      resize();
    last = t;
    const pickupView = pickupsView(s, p, item, dt, holding);
    item = pickupView.inspection;
    const pose = step(p, dt, reduced.matches);
    pose.pickupKey = pickupView.key;
    pose.pickupCut = pickupView.cut;
    pose.pickupHardReset = pickupView.hard;
    pose.pickupFirstAward = pickupView.firstAward;
    pose.transition = transition(p, yaw, dt, reduced.matches, item?.active || item?.mix > 0);
    pose.roll += pose.transition.roll;
    pose.inspection = item;
    exert(p, pose, dt, reduced.matches, item?.active || item?.mix > 0);
    const jump = vaultPose(p, reduced.matches);
    pose.arc = jump.lift;
    pose.brace = jump.brace;
    pose.land = reduced.matches ? 0 : jump.land;
    const fov = (fixed ? 75 : settings().fov) + (reduced.matches ? 0 : pose.run * 4);
    if (Math.abs(camera.fov - fov) > 0.005) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const crossing = vaultView(p, jump, pitch, reduced.matches);
    pose.height += crossing.rise;
    const downed = reduced.matches ? Number(!!p.caught) : collapse(p);
    pose.height += (0.91 - pose.height) * downed;
    camera.position.set(p?.x ?? 0, pose.height, p?.z ?? 8);
    const offset = peekView(s, p, yaw, dt, reduced.matches);
    pose.lean = offset;
    camera.position.x += offset.x;
    camera.position.z += offset.z;
    pose.roll += offset.roll;
    camera.rotation.set(crossing.pitch, yaw, pose.roll, "YXZ");
    if (p?.camera === "linen") {
      camera.position.set(15.5, 2.47, -10.55);
      camera.rotation.set(-0.28, 0.045, 0, "YXZ");
    } else if (p?.camera) {
      camera.position.set(2.47, 2.86, 9.24);
      camera.rotation.set(-0.267, 0.235, 0);
    }
    const cover = shelter(p, yaw, pitch, dt, reduced.matches);
    document.body.style.setProperty("--shade", cover?.mix || 0);
    document.body.classList.toggle("slats", !!cover && !cover.bed);
    document.body.classList.toggle("under", !!cover && cover.bed);
    pose.cover = cover?.mix || 0;
    if (cover) {
      camera.position.x += (cover.x - camera.position.x) * cover.slide;
      camera.position.z += (cover.z - camera.position.z) * cover.slide;
      camera.position.y += (cover.height - camera.position.y) * cover.lower;
      camera.rotation.set(cover.pitch, cover.yaw, 0, "YXZ");
    }
    const peek = search(p, dt, reduced.matches);
    pose.search = peek;
    if (peek) {
      camera.position.y += (0.202 - camera.position.y) * peek;
      camera.rotation.x += (-0.065 - camera.rotation.x) * peek;
    }
    pose.help = helping(p, dt, reduced.matches);
    camera.position.y -= pose.help.drop;
    camera.rotation.x += pose.help.pitch;
    pose.tuck = tuck(s, p, yaw, pitch, dt, reduced.matches, offset);
    pose.light = aim(p, yaw, pitch, dt, pose, reduced.matches);
    if (!reduced.matches) pose.light.power *= 1 - pose.help.returning;
    pose.reduced = reduced.matches;
    if (offset.shift) pose.light.origin = safeLampOrigin(s, camera);
    // Use the actual rendered eye, including crouch, pitch and lean.
    // Planted, paired and concealment poses have their own contact solver.
    if (!p.camera && !p.out && !p.caught && !p.vault && !p.cover &&
        p.hidden == null && p.gesture?.partner == null &&
        p.gesture?.searchSpot == null && !pose.search &&
        !["Crawl", "Prone"].includes(p.motion)) {
      camera.updateMatrixWorld(true);
      pose.clearance = interactionClearance(s,camera);
      pose.light.origin = pose.clearance.lampOrigin(pose.light.origin || lampMount);
    }
    pose.light.power *= 1 - 0.89 * pose.tuck;
    pose.light.y -= 0.068 * pose.tuck;
    const down = p.camera ? 0 : T.MathUtils.smoothstep(-pitch, 0.56, 1.34);
    // Cap the hotspot as the beam hits nearby worktops, then the floor.
    const worktop = T.MathUtils.smoothstep(-pitch, 0.23, 0.68);
    pose.light.power *= (1 - 0.45 * worktop) * (1 - 0.933 * down);
    pose.light.floorAim = 0.365 * down;
    if (p?.gesture?.station) pose.light.power *= 0.36;
    if (p?.gesture?.door != null || p?.gesture?.bell) pose.light.power *= 0.45;
    const lift = p.gesture?.station?.startsWith("lift");
    const u = lift ? 0.78 - p.gesture.remaining : 0;
    const dim =
      lift && !reduced.matches
        ? T.MathUtils.smoothstep(u, 0.41, 0.54) *
          (1 - T.MathUtils.smoothstep(u, 0.59, 0.78))
        : 0;
    canvas.style.filter = p.camera
      ? "grayscale(.84) sepia(.21) hue-rotate(91deg) contrast(1.1)"
      : dim
        ? "brightness(" + (1 - dim) + ")"
        : "";
    const local = pickupView.player;
    const { object, clues, pickups, power } = update(s, local, t / 1000, pose.light);
    const others =
      s?.players.filter(
        (q) =>
          q.id !== p.id && sameLevel(q, p) && !q.out && (q.hidden == null || q.cover),
      ) || [];
    if (!online && p.preview) {
      requestActor("Silencer");
      if (cast.has("Silencer")) rehearsalTime += dt;
      others.push(rehearsal(rehearsalTime, reduced.matches));
    } else rehearsalTime = 0;
    // Multiplayer only requests the occupied remote roles.
    if (online || s.trial || s.drill)
      for (const q of s.players) if (q.id !== p.id) requestActor(q.role);
    // Pose partners first, even if the assisting model loaded first.
    const assisting = others
      .filter((q) => q.gesture?.partner != null)
      .map((q) => q.role);
    const ordered = assisting.length
      ? [...cast].sort(
          ([a], [b]) =>
            Number(assisting.includes(a)) - Number(assisting.includes(b)),
        )
      : cast;
    for (const [role, a] of ordered) {
      const q = others.find((o) => o.role === role);
      a.observe(q);
      a.scene.visible = !!q;
      a.shadow.visible = !!q && !q.vault;
      if (!q) {
        a.litLamp = undefined;
        continue;
      }

      const sheltering = coverPose(q);
      const mode = sheltering
        ? "Idle"
        : q.caught
          ? "Captured"
          : q.motion || "Idle";
      a.scene.position.set(
        sheltering?.x ?? q.x,
        1.29 * arc(q),
        sheltering?.z ?? q.z,
      );
      a.detail?.(a.scene.position.distanceToSquared(camera.position),
        settings().adaptive && !q.gesture && !q.vault && !sheltering,
        Math.min(budget.scale, settings().resolution / 100));
      const leanOffset = lean(s, q, q.yaw, q.lean);
      a.scene.rotation.z = 0;
      const bodyTurn = a.steer(q, dt, reduced.matches);
      a.scene.rotation.y = sheltering
        ? sheltering.yaw + Math.PI
        : bodyTurn.angle;
      const partner =
        q.gesture?.partner == null
          ? null
          : others.find(
              (b) =>
                b.id === q.gesture.partner &&
                !b.cover &&
                b.gesture?.partner == null,
            );
      const point =
        q.gesture?.partner === p.id && !p.cover
          ? incomingGrip(p, q, camera.position.y)
          : (partner && cast.get(partner.role)?.grip(q)) || aimPoint(s, q);
      const acting = point
        ? {
            ...q,
            gesture: { ...q.gesture, anchor: q.gesture.target, target: point },
          }
        : q;
      const exertionPose = a.play(
        mode,
        dt,
        { ...acting, bodyTurn: sheltering ? null : bodyTurn, sheltering, leanOffset },
        attention(s, q),
        reduced.matches,
      );
      a.litLamp = a.showLamp(acting, dt, reduced.matches, s, exertionPose);
      if (q.gesture?.collected) {
        const g = q.gesture;
        carry(
          g.cell
            ? pickups.find(([entry]) => entry.id === g.cell)?.[1]
            : clues[g.record],
          q,
          a.scene,
          !!g.cell,
        );
      }
      a.feet.refresh(!q.vault && !(sheltering?.mix > 0.42));
    }
    spill?.(s, p, cast, p.camera ? camera.position : p, camera);
    if (localRig.update(p, yaw, pitch, pose, dt, s))
      canvas.dataset.body = p.appearance || p.role;
    else delete canvas.dataset.body;
    if (record) renderer.info.reset();
    const sample = measure && gpu?.begin?.();
    try {
      fast?.power(power);
      renderer.render(scene, camera);
    } finally {
      if (sample) gpu.endWorld();
    }
    inspect?.(scene, cast, camera);
    pose.vaultHands =
      vaultHands(local, camera) ||
      floorBrace(local, camera, reduced.matches) ||
      crawlingHands(local, camera, dt, reduced.matches);
    if (local.gesture?.partner != null) {
      const other = others.find(
        (q) => q.id === local.gesture.partner && !q.cover,
      );
      if (other)
        pose.assist = assistPoints(camera, cast.get(other.role)?.grip(local));
    }
    setContact(
      local,
      pose,
      camera,
      searchContact(local, aimPoint(s, local)),
      object,
      s,
    );
    if (sample) gpu.beginHands();
    try {
      drawHands(local, t / 1000, dt, s?.dark > 0, pose);
    } finally {
      if (sample) gpu.endHands();
    }
  }
  return {
    render,
    prepare,
    get gpu() {
      return gpu;
    },
    get width() {
      return canvas.width;
    },
    get height() {
      return canvas.height;
    },
    resetGpu() {
      if (record) {
        gpu?.dispose?.();
        gpu = gpuTimer(renderer.getContext());
      }
    },
    workload: record ? renderer.info.render : undefined,
    stats() {
      if (!diagnostics && !settings().stats) return;
      const values = budget.stats;
      return (
        (values
          ? values.fps + " fps · p90 " + values.p90 + " ms"
          : "Measuring") +
        " · " +
        canvas.width +
        "×" +
        canvas.height
      );
    },
    dispose() {
      disposed = true;
      unsubscribe();
      window.removeEventListener("resize", resetSize);
      document.removeEventListener("visibilitychange", budget.reset);
      document.body.classList.remove("under", "slats");
      document.body.style.removeProperty("--shade");
      localRig.dispose();
      disposeScene(scene);
      drawHands.dispose();
      gpu?.dispose?.();
      fast?.dispose();
      renderer.dispose();
    },
  };
}
