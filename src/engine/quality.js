import {settings,change} from "../settings.js";
let override;
export function liteMode() {
  if (override !== undefined) return override;
  const preference = new URLSearchParams(location.search).get("quality");
  if (["lite", "full"].includes(preference)) return preference === "lite";
  if(settings().quality!=="auto")return settings().quality==="lite";
  return matchMedia("(pointer: coarse)").matches || navigator.deviceMemory <= 4;
}
export function setLite(value) {
  override = value;
  change({quality:value?"lite":"full"});
}

// Presentation only. Never feed timing adjustments back into simulation.
export function frameBudget(adaptive) {
  const tiers = [1, 0.9, 0.8, 0.72, 0.6];
  let severe = 0, tier = 0,
    slow = 0,
    fast = 0,
    elapsed = 0,
    stats;
  const frames = [];
  function reset() {
    severe = slow = fast = elapsed = frames.length = 0;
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
    sample(ms) {
      if (!(ms > 0) || ms > 1500) {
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
      const medianFrame=frames[Math.floor(frames.length/2)];
      frames.length = elapsed = 0;
      if (!adaptive) return false;
      // Severe sustained stalls need a quicker response than one tier
      // per three seconds. Use the median so a shader compile cannot trigger it.
      severe = medianFrame >= 160 ? severe+1 : 0;
      slow = p90 > (tier >= 3 ? 85 : 37) ? slow + 1 : 0;
      fast = p90 < (tier === 4 ? 34 : 23) ? fast + 1 : 0;
      const next = severe>=2 ? 4 :
        slow >= (tier === 3 ? 3 : 2)
          ? Math.min(tiers.length - 1, tier + 1)
          : fast >= 4
            ? Math.max(0, tier - 1)
            : tier;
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
