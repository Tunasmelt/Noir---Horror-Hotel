import {settings,change} from "../settings.js";
let override;
export function liteMode() {
  if (override !== undefined) return override;
  const preference = new URLSearchParams(location.search).get("quality");
  if (["lite", "full"].includes(preference)) return preference === "lite";
  if(settings().quality!=="auto")return settings().quality==="lite";
  // Memory and pointer type are poor predictors of fragment throughput.
  // Start with one remote shadow and allow players to opt into Full.
  return true;
}
export function setLite(value) {
  override = value;
  change({quality:value?"lite":"full"});
}

// Presentation only. Never feed timing adjustments back into simulation.
export function frameBudget(adaptive) {
  const tiers = [1, 0.9, 0.8, 0.72, 0.6, 0.45];
  let stalls = 0, severe = 0, tier = 0,
    slow = 0,
    fast = 0,
    elapsed = 0,
    stats;
  const frames = [];
  function reset() {
    stalls = severe = slow = fast = elapsed = frames.length = 0;
    stats = undefined;
  }
  return {
    reset,
    get scale() {
      return tiers[tier];
    },
    get stats() {
      return stats;
    },
    sample(ms, cap = 60) {
      if (ms > 1500 && Number.isFinite(ms)) {
        // One suspension is noise. Repeated multi-second frames need relief.
        if (++stalls >= 3 && adaptive && tier < 5) {
          reset();
          tier = 5;
          return true;
        }
        severe = slow = fast = elapsed = frames.length = 0;
        stats = undefined;
        return false;
      }
      stalls = 0;
      if (!(ms > 0) || !Number.isFinite(ms)) {
        reset();
        return false;
      }
      elapsed += ms;
      frames.push(ms);
      if (elapsed < 1500 || frames.length < 4) return false;
      frames.sort((a, b) => a - b);
      const p90 = frames[Math.ceil(frames.length * 0.9) - 1];
      stats = {
        fps: Math.round((frames.length * 1000) / elapsed),
        p90: Math.round(p90),
      };
      // Use the mean to handle uneven display cadence (45 FPS on a 60 Hz
      // display alternates between one and two refreshes). Trim one stall.
      const mean = (elapsed - frames.at(-1)) / (frames.length - 1);
      frames.length = elapsed = 0;
      if (!adaptive) return false;
      const target = 1000 / Math.min(45, cap || 60);
      const limit = cap < 60 ? target * 1.07 : target + .2;
      const recover = cap < 60 ? target * 1.015 : 18.5;
      severe = mean > limit * 2 ? severe + 1 : 0;
      slow = mean > limit ? slow + 1 : 0;
      fast = mean < recover ? fast + 1 : 0;
      let next = tier;
      if (fast >= 4) next = Math.max(0, tier - 1);
      else if (tier < 4 && severe >= 2) next = 4;
      else if (slow >= 2) next = Math.min(tiers.length - 1, tier + 1);
      if (next === tier) return false;
      tier = next;
      severe = slow = fast = 0;
      return true;
    },
  };
}

// Only pace the renderer. Never delay simulation, network, input or audio.
export function drawClock(){
  let next=0,lastCap=0;
  return (now,cap)=>{
    if(!cap || lastCap!==cap){lastCap=cap;next=now;}
    if(!cap)return true;
    if(now+.4<next)return false;
    const interval=1000/cap;
    next=now-next>interval ? now+interval : next+interval;
    return true;
  };
}
