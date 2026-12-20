import { start } from "../../shared/match.js";
import { profile } from "./profile.js";

// Keep the same viewpoint and pose cycle for each lighting condition.
export const stages = ["Team lights", "Your light", "Lights off"];
export function galleryTest() {
  const state = start([1, 2, 3, 4, 5, 6]);
  state.time = 890;
  const player = state.players[2];
  const meter = profile();
  let index = 0,
    last,
    elapsed = 0,
    warm = true,
    work;
  const costs = {};
  function pause() {
    last = undefined;
    meter.interrupt();
  }
  return {
    state,
    player,
    pause,
    get stage() {
      return stages[index];
    },
    get remaining() {
      return Math.ceil((20000 - elapsed) / 1000);
    },
    step(now, world) {
      if (index === stages.length) return true;
      const stage = stages[index];
      if (!warm) {
        meter.frame(now, stage, world.width, world.height, work);
        if (last !== undefined) elapsed += Math.max(0, now - last);
        last = now;
        if (elapsed >= 20000) {
          costs[stage] = world.gpu.read();
          index++;
          if (index === stages.length) return true;
          pause();
          world.resetGpu();
          elapsed = 0;
          warm = true;
        }
      }
      for (const q of state.players) {
        q.light = index === 0 || (index === 1 && q === player);
        if (q === player) continue;
        const t = elapsed / 1000;
        q.yaw = (q.hunter ? Math.PI : 0) + 0.48 * Math.sin(1.7 * t + q.id);
        q.pitch = 0.2 * Math.sin(1.1 * t + q.id);
        q.motion = Math.floor(t / 3 + q.id) % 4 === 0 ? "Crouch" : "Idle";
        q.low = q.motion === "Crouch";
      }
      world.render(state, player, 0, 0, null, !warm);
      work = world.workload;
      warm = false;
      return false;
    },
    report() {
      return {
        ...meter.read(),
        benchmark: costs,
        mode: "Gallery test",
        role: player.role,
        seats: 6,
      };
    },
  };
}
