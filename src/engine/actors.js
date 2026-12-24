import { torsoLean } from "./posture.js";
import { exertion } from "./exertion.js";
import { gait } from "../../shared/gait.js";
import { groundHands } from "./crawl.js";
import { vaultContact, settleFeet } from "./vaultContact.js";
import { shoulderGrip } from "./assist.js";
import { collapse } from "../../shared/partner.js";
import { features } from "./features.js";
import { steering, turnClip } from "./steering.js";
import { respiration } from "./tailoring.js";
import { vaultPose } from "../../shared/vault.js";
import { liteMode } from "./quality.js";
import { secondary } from "./secondary.js";
import { contacts, solve } from "./ik.js";
import { surfaces } from "./surfaces.js";
import { face } from "./face.js";
import { blendClips } from "./blend.js";
import { gesture } from "../../shared/gestures.js";
import { crawlPose } from "../../shared/injury.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const loader = new GLTFLoader();
export const roles = [
  "Silencer",
  "Detective",
  "Journalist",
  "Hacker",
  "Medic",
  "Insider",
];
export async function actor(name, lite = liteMode()) {
  const { scene, animations } = await loader.loadAsync(
    (lite ? "/lite/" : "/models/") + name + ".glb",
  );
  return animateCast(name, { scene, animations }, lite);
}
// Open the fingers as the lever leaves the original grasp. A stalled
// panel can stay in the hand until the normal timed release.
export function observerGesture(player) {
  const pose = gesture(player);
  const g = player?.gesture;
  if (pose.reach && g?.searchSpot != null) {
    // Withdraw before the occupant crosses the threshold.
    const hold = 1 - T.MathUtils.smoothstep(pose.progress, 0.4, 0.7);
    return {
      ...pose,
      sweep: 0,
      reach: pose.reach * hold,
      grip: pose.grip * hold * (g.fixture ? 1 : 0.32),
    };
  }
  if (pose.reach && g?.kind === "collect" && (g.cell || g.record != null)) {
    const ramp = (a, b) => T.MathUtils.smoothstep(pose.progress, a, b);
    const reach = ramp(0, 0.37) * (1 - ramp(0.87, 1));
    const curl = ramp(0.21, 0.4) * (1 - ramp(0.86, 0.99));
    return {
      ...pose,
      reach,
      grip: curl * (g.cell ? 0.95 : 0.64),
      twist: curl * 0.42,
      lift: g.collected ? ramp(0.42, 0.68) : 0,
      pocket: g.collected ? ramp(0.66, 0.88) : 0,
    };
  }
  if (!pose.grip || g?.door == null || g.returnCatch || !g.anchor || !g.target)
    return pose;
  const separation = Math.hypot(
    g.target.x - g.anchor.x,
    g.target.z - g.anchor.z,
  );
  const hold = 1 - T.MathUtils.smoothstep(separation, 0.085, 0.27);
  return { ...pose, grip: pose.grip * hold, twist: pose.twist * hold };
}
export function animateCast(name, { scene, animations }, lite = false) {
  surfaces(scene, lite);
  const mixer = new T.AnimationMixer(scene);
  const actions = Object.fromEntries(
    animations.map((c) => [c.name, mixer.clipAction(c)]),
  );
  const blend = blendClips(actions),
    steer = steering();
  const pivot = mixer.clipAction(
    turnClip(animations.find((a) => a.name === "Walk")),
  );
  let limp = 0,
    crawlingWeight = 0,
    prone = 0;
  const bones = Object.fromEntries(
    scene
      .getObjectByProperty("isSkinnedMesh", true)
      .skeleton.bones.map((b) => [b.name, b]),
  );
  features(scene, bones, name, lite);
  let breath = respiration(bones),
    step = gait(),
    effort = exertion();
  const follow = secondary(scene, name, lite);
  const bend = torsoLean(bones);
  let plant = contacts(scene, bones);
  const expression = face(scene, bones, name);
  scene.scale.setScalar(name === "Silencer" ? 1.15 : 1);
  let clock = 0,
    gaze = 0;
  const rest = Object.values(bones).map((b) => ({
    b,
    q: b.quaternion.clone(),
    v: b.position.clone(),
    bindQ: b.quaternion.clone(),
    bindV: b.position.clone(),
  }));
  function play(mode, dt, player, focus, reduced = false) {
    clock += dt;
    const style = mode;
    mode = { Crawl: "Sneak", Prone: "Crouch", Limp: "Walk" }[mode] || mode;

    const steeringPose = player?.bodyTurn;
    // The crawl already lowers the whole skeleton. Add the captured kneel
    // only after the head and shoulders have cleared the bed or panels.
    const exit = player?.sheltering;
    const reaction =
      exit && player.caught
        ? 1 - T.MathUtils.smoothstep(exit.t, 0, exit.bed ? 0.34 : 0.38)
        : player?.reaction && !reduced
          ? collapse(player)
          : undefined;
    blend(
      reaction != null && mode === "Captured" ? "Idle" : mode,
      dt,
      steeringPose?.back ? -player.stride : player?.stride,
      style === "Limp" ? 0 : player?.boost,
      reaction,
    );
    if (steeringPose?.step) {
      if (!pivot.isScheduled()) pivot.play();
      pivot.setEffectiveTimeScale(0);
      pivot.time = steeringPose.phase * 0.56;
      pivot.setEffectiveWeight(steeringPose.step);
      for (const a of Object.values(actions))
        if (a.isScheduled())
          a.setEffectiveWeight(
            a.getEffectiveWeight() * (1 - steeringPose.step),
          );
    } else if (pivot.isScheduled()) pivot.stop();
    limp = T.MathUtils.damp(limp, Number(style === "Limp"), 14, dt);
    prone = T.MathUtils.damp(
      prone,
      Number(style === "Crawl" || style === "Prone"),
      12,
      dt,
    );
    for (const { b, q, v } of rest) {
      b.quaternion.copy(q);
      b.position.copy(v);
    }
    mixer.update(dt * (style === "Limp" ? 0.68 : 1));
    for (const { b, q, v } of rest) {
      q.copy(b.quaternion);
      v.copy(b.position);
    }
    const hand = observerGesture(player);
    if (steeringPose) {
      bones.Spine.rotation.y += steeringPose.twist * 0.37;
      bones.Chest.rotation.y += steeringPose.twist * 0.52;
      bones.Spine.rotation.z += steeringPose.bank;
    }
    bones.ArmR.rotation.x -= 1.19 * hand.reach;
    bones.ForearmR.rotation.z += hand.twist;
    bones.ArmL.rotation.x -= 1.12 * hand.support;
    bones.Spine.rotation.z += 0.17 * limp;
    bones.Spine.rotation.x += 0.17 * limp;
    bones.ShinL.rotation.x += 0.25 * limp;
    crawlingWeight = T.MathUtils.damp(
      crawlingWeight,
      Number(style === "Crawl"),
      16,
      dt,
    );
    if (prone > 0.0001) {
      const phase = Number.isFinite(player?.stride)
        ? player.stride * Math.PI
        : clock * 6;
      const pose = crawlPose(phase, crawlingWeight);
      const lower = (joint, x) => {
        const b = bones[joint];
        b.rotation.set(
          T.MathUtils.lerp(b.rotation.x, x, prone),
          b.rotation.y * (1 - prone),
          b.rotation.z * (1 - prone),
        );
      };
      bones.Hips.position.y = T.MathUtils.lerp(
        bones.Hips.position.y,
        pose.hips,
        prone,
      );
      lower("Spine", pose.spine);
      lower("Head", pose.head);
      for (const [i, side] of ["L", "R"].entries()) {
        for (const joint of ["Thigh", "Shin", "Arm", "Forearm"])
          lower(joint + side, pose.limbs[i][joint.toLowerCase()]);
        lower("Foot" + side, 0);
      }
    }
    if (hand.reach > 0) {
      bones.Chest.rotation.x += hand.reach * 0.085;
      bones.Chest.rotation.y -= hand.reach * 0.1;
      bones.HandR.rotation.y += 0.19 * hand.reach;
      bones.HandR.rotation.z += hand.twist * 0.5;
      for (const [i, digit] of [
        "Index",
        "Middle",
        "Ring",
        "Little",
      ].entries()) {
        for (const j of [1, 2, 3]) {
          const curl =
            (hand.grip * (0.44 + 0.08 * i) +
              (i === 0 ? -0.16 : 0.52) * hand.point) *
            (j === 2 ? 1.3 : 0.83);
          bones[digit + j + "R"].rotation.z -= curl;
          bones[digit + j + "L"].rotation.z += hand.support * 0.23;
        }
      }
      bones.Thumb2R.rotation.y += hand.grip * 0.38;
    }
    const { lift, brace, land } = vaultPose(player);
    if (lift || brace || land) {
      bones.Spine.rotation.x += 0.34 * brace + 0.13 * land;
      bones.Chest.rotation.y -= 0.34 * lift;
      bones.ArmR.rotation.x -= 0.86 * brace;
      bones.ForearmR.rotation.x -= 0.31 * brace;
      bones.ThighR.rotation.x -= 0.42 * lift;
      bones.ShinR.rotation.x += 0.47 * lift;
      bones.ThighL.rotation.x -= 0.23 * lift;
      bones.ShinL.rotation.x += 0.23 * lift;
      bones.Hips.position.y -= 0.068 * land;
    }
    const hide = player?.sheltering;
    if (hide) hidePose(scene, bones, hide, reduced);
    // Both viewpoints use the same distance phase and stamina envelope.
    // Gallery clip previews have no simulation player and retain their own pacing.
    const live = player && Number.isFinite(player.energy);
    const exertionPose = live ? step(player, dt, reduced) : {};
    effort(live ? player : undefined, exertionPose, dt, reduced);
    const inhale = breath(style, player, dt, reduced, hand.reach, exertionPose);
    bend(player);
    exertionPose.leanOffset = player?.leanOffset;
    if (!hide || hide.t < 0.35) plant(style, player, hand);
    if (
      player &&
      !hide &&
      !hand.reach &&
      !player.caught &&
      !player.vault &&
      prone > 0.25
    )
      groundHands(scene, bones, player, prone, crawlingWeight);
    if (player?.vault) vaultContact(scene, bones, player);
    else if (player?.impact > 0 && mode === "Idle") settleFeet(scene, bones);
    follow(style, dt, player, reduced, inhale, hand.reach);
    let look = focus;
    if (hand.reach && player?.gesture?.target && !focus?.threat) {
      const { x, y, z } = player.gesture.target;
      look = new T.Vector3(x, y, z);
    }
    // The eyes lead a search. The shoulders only follow part of the tilt.
    const track =
      player?.light &&
      !look?.threat &&
      !hand.reach &&
      !player.vault &&
      !player.caught &&
      prone < 0.1;
    const tilt = track
      ? T.MathUtils.clamp(-(player.pitch ?? 0), -0.72, 0.88)
      : 0;
    gaze = reduced ? tilt : T.MathUtils.damp(gaze, tilt, 13, dt);
    bones.Neck.rotation.x += 0.16 * gaze;
    bones.Head.rotation.x += 0.31 * gaze;
    expression(style, dt, hide ? undefined : look, player);
    return exertionPose;
  }
  scene.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = !lite;
    }
  });
  function resetPose() {
    blend.reset();
    steer.reset();
    if (pivot.isScheduled()) pivot.stop();
    for (const { b, q, v, bindQ, bindV } of rest) {
      b.quaternion.copy(q.copy(bindQ));
      b.position.copy(v.copy(bindV));
    }
    // A visibility/teleport cut is not a normal crossfade: discard all
    // retained pose, camera-independent cloth, facial and foot-lock state.
    clock = limp = crawlingWeight = prone = gaze = 0;
    breath = respiration(bones);
    step = gait();
    effort = exertion();
    plant = contacts(scene, bones);
    follow.reset();
    expression.reset();
  }
  return { scene, play, steer, resetPose, grip: shoulderGrip(bones) };
}

// A low slide clears the footboard. The shoulder turn comes before the
// wardrobe closes. Bone lengths and the player's collision centre stay fixed.
function hidePose(scene, b, c, reduced) {
  const f = c.flat,
    phase = 2 * Math.PI * c.slide;
  if (!c.bed) {
    const step = reduced ? 0 : Math.sin(phase);
    b.Hips.position.y += 0.15 * c.slide;
    b.Spine.rotation.x += 0.18 * c.mix;
    b.ThighL.rotation.x -= 0.42 * step;
    b.ThighR.rotation.x += 0.42 * step;
    b.ShinL.rotation.x += 0.56 * Math.max(0, step);
    b.ShinR.rotation.x += 0.56 * Math.max(0, -step);
    return;
  }
  const fold = Math.sin(f * Math.PI);
  b.Hips.position.y =
    T.MathUtils.lerp(b.Hips.position.y, 0.135, f) - 0.112 * fold;
  b.Hips.rotation.x += (f * Math.PI) / 2;
  b.Spine.rotation.x += 0.49 * fold;
  b.Neck.rotation.x -= 0.8 * f;
  b.Head.rotation.x -= 0.62 * f;
  // Idle clips have different resting head pitches. Correct the upper
  // spine against a common pillow height without moving the pelvis.
  const head = scene.worldToLocal(b.Head.getWorldPosition(new T.Vector3()));
  b.Spine.rotation.x +=
    T.MathUtils.clamp((head.y - 0.136) * 1.48, -0.3, 0.3) *
    T.MathUtils.smoothstep(f, 0.88, 1);
  const step = T.MathUtils.smoothstep;
  const point = (x, y, z) => scene.localToWorld(new T.Vector3(x, y, z));
  const pole = (x, y, z) =>
    new T.Vector3(x, y, z).transformDirection(scene.matrixWorld);
  for (const [i, side] of ["R", "L"].entries()) {
    const alternate = (i ? 1 : -1) * Math.sin(phase) * (reduced ? 0 : 1);
    const sign = Math.sign(b["Thigh" + side].position.x);
    const w = step(f, 0.1, 0.51);
    solve(
      b["Arm" + side],
      b["Forearm" + side],
      b["Hand" + side],
      point(sign * 0.28, 0.104, 0.84 + 0.08 * alternate),
      pole(sign * 0.86, 0.1, -0.38),
      w,
    );
    solve(
      b["Thigh" + side],
      b["Shin" + side],
      b["Foot" + side],
      point(
        sign * (0.11 + 0.07 * fold),
        0.118,
        -0.085 - 0.697 * step(f, 0.06, 0.95),
      ),
      pole(sign * (0.14 + 0.9 * f), 0.04, 1 - f),
      step(f, 0, 0.14),
      true,
    );
    b["Foot" + side].rotation.x -= 0.33 * f;
  }
}

// A remote rig is cached by role even while it is on another floor or hidden.
// Reset once on re-entry/cuts, but preserve continuous turns and gait blends.
export function observedPose(actor, resetLamp = () => {}) {
  let previous;
  return p => {
    if (!p) { previous = undefined; return false; }
    const cut = !previous || previous.id !== p.id || previous.role !== p.role ||
      Math.hypot(p.x - previous.x, p.z - previous.z) > 2.8 ||
      (Number.isFinite(p.stride) && Number.isFinite(previous.stride) &&
       p.stride < previous.stride - 0.75);
    previous = { id: p.id, role: p.role, x: p.x, z: p.z, stride: p.stride };
    if (cut) { actor.resetPose(); resetLamp(); }
    return cut;
  };
}
