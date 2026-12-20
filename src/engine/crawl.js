import { Vector3, MathUtils } from "three";
import { solve, turn } from "./ik.js";
import { strideLength } from "../../shared/gait.js";
import { floorAt, footing } from "../../shared/floor.js";
import { ease } from "../../shared/props.js";

export const crawling = (p) => p?.motion === "Crawl" || p?.motion === "Prone";
// One stance per travelled stride, then an unloaded return over the rug.
export function crawlStep(p, side, weight) {
  const u = ((((p.stride || 0) + (side > 0 ? 1 : 0)) % 2) + 2) % 2;
  const swing = u > 1;
  const span = strideLength.Crawl * footing[floorAt(p)].length;
  return {
    offset: span * weight * (swing ? ease(1, 2, u) - 0.5 : 0.5 - u),
    lift: swing ? 0.085 * weight * Math.sin(Math.PI * (u - 1)) ** 2 : 0,
  };
}
export function crawlView() {
  let mix = 0,
    weight = 0,
    id;
  return (p, camera, dt, reduced) => {
    if (
      !p ||
      id !== p.id ||
      p.out ||
      p.caught ||
      p.cover ||
      p.hidden != null ||
      p.vault ||
      p.camera ||
      p.gesture
    ) {
      mix = weight = 0;
      id = p?.id;
      if (
        !crawling(p) ||
        p?.gesture ||
        p?.caught ||
        p?.cover ||
        p?.vault ||
        p?.camera ||
        p?.out ||
        p?.hidden != null
      )
        return;
    }
    const active = crawling(p);
    mix = reduced
      ? Number(active)
      : MathUtils.clamp(mix + ((active ? 1 : -1) * dt) / 0.23, 0, 1);
    weight = reduced
      ? 0
      : MathUtils.damp(weight, Number(p.motion === "Crawl"), 16, dt);
    if (!mix) return;
    const yaw = camera.rotation.y,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const point = (side) => {
      const step = crawlStep(p, side, weight);
      const heading = Number.isFinite(p.direction) ? p.direction : yaw;
      const lateral = 0.174 * side;
      return camera.worldToLocal(
        new Vector3(
          p.x + dz * lateral - dx * 0.79 - Math.sin(heading) * step.offset,
          0.036 + step.lift,
          p.z - dx * lateral - dz * 0.79 - Math.cos(heading) * step.offset,
        ),
      );
    };
    return {
      load: ease(0.4, 1, mix),
      reflect: mix > 0.39,
      stow: ease(0, 0.39, mix),
      left: point(-1),
      right: point(1),
      fov: camera.fov,
    };
  };
}

const pos = (b) => b.getWorldPosition(new Vector3());
export function groundHands(scene, bones, p, prone, weight) {
  const blend = ease(0.25, 0.93, prone);
  if (!blend) return;
  for (const side of [-1, 1]) {
    const k = side < 0 ? "R" : "L";
    const wrist = bones["Hand" + k],
      mid = bones["Middle2" + k],
      arm = bones["Arm" + k];
    const step = crawlStep(p, side, weight);
    const goal = scene.localToWorld(
      new Vector3(-side * 0.25, 0.109 + step.lift, 0.48 + step.offset),
    );
    const pole = new Vector3(-side * 0.65, -0.32, -0.8).applyQuaternion(
      scene.quaternion,
    );
    solve(arm, bones["Forearm" + k], wrist, goal, pole, blend);
    const from = pos(mid).sub(pos(wrist));
    const to = new Vector3(side * 0.1, -0.44, 1)
      .applyQuaternion(scene.quaternion)
      .normalize();
    turn(wrist, from, from.clone().normalize().lerp(to, blend));
  }
}
