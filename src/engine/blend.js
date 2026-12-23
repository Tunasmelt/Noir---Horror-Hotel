// Normalize every frame so a reversal mid-transition never drops into bind pose.
export function blendClips(actions) {
  const entries = Object.entries(actions),
    weights = {};
  let initialized = false;
  const blend = (mode, dt, stride, boost, kneel) => {
    const running =
      (mode === "Walk" || mode === "Sprint") &&
      Number.isFinite(boost) &&
      actions.Walk &&
      actions.Sprint;
    const speed = Math.max(0, Math.min(1, boost ?? 0));
    const alpha =
      kneel != null
        ? 1
        : initialized
          ? 1 - Math.exp(-dt * (mode === "Captured" ? 24 : 15))
          : 1;
    initialized = true;
    for (const [name, action] of entries) {
      const normal = running
        ? name === "Sprint"
          ? speed
          : name === "Walk"
            ? 1 - speed
            : 0
        : Number(name === mode);
      const target =
        kneel == null
          ? normal
          : name === "Captured"
            ? kneel
            : normal * (1 - kneel);
      const w = (weights[name] || 0) * (1 - alpha) + target * alpha;
      weights[name] = w;
      if (w < 0.0001 && !target) {
        action.stop();
        continue;
      }
      if (!action.isScheduled()) action.play();
      action.setEffectiveWeight(w);
      if (
        ["Walk", "Sprint", "Sneak"].includes(name) &&
        Number.isFinite(stride)
      ) {
        const duration = action.getClip().duration;
        action.time = ((((stride % 2) + 2) % 2) / 2) * duration;
        action.setEffectiveTimeScale(0);
      } else action.setEffectiveTimeScale(1);
    }
  };
  blend.reset = () => {
    initialized = false;
    for (const [name, action] of entries) {
      weights[name] = 0;
      action.stop();
    }
  };
  return blend;
}
