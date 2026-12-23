// Visual only. Travel owns the arm cycle, stamina owns the slower breath.
export function exertion() {
  let owner, phase = 0, effort = 0, swing = 0;
  return (p, pose, dt, reduced, inspecting = false) => {
    const blocked = !p || reduced || inspecting || p.out || p.caught || p.camera ||
      p.hidden != null || p.cover || p.gesture || p.vault || p.low || p.injured;
    if (blocked || p.id !== owner) {
      owner = p?.id;
      phase = effort = swing = 0;
    }
    pose.armRaise = pose.pump = pose.breath = pose.fatigue = 0;
    if (blocked) return;
    const debt = Math.max(0, Math.min(1, 1 - (p.energy ?? 100) / 100));
    const target = p.tired ? 1 : debt * debt;
    effort += (target - effort) * (1 - Math.exp(-dt * (target > effort ? 6 : 2)));
    // Let the returning hand settle even when a sprint ends mid-stride.
    const drive = p.motion === "Sprint" && !p.tired ? pose.run : 0;
    swing += (drive * Math.sin(pose.phase - 0.38) - swing) *
      (1 - Math.exp(-dt * 23));
    phase = (phase + dt * (2.7 + 3.4 * effort)) % (2 * Math.PI);
    pose.pump = swing;
    pose.armRaise = 0.050 * pose.run;
    pose.fatigue = effort;
    pose.breath = effort * (Math.sin(phase) + 0.12 * Math.sin(2 * phase));
  };
}

export function armEffort(left, right, pose) {
  const { pump = 0, breath = 0, fatigue = 0 } = pose;
  left.position.z += 0.058 * pump;
  left.position.y += (pose.armRaise || 0) + 0.035 * pump + 0.019 * breath - 0.012 * fatigue;
  left.rotation.x += 0.18 * pump + 0.04 * breath;
  // The tucked lamp takes priority over secondary motion near a solid.
  const room = 1 - Math.max(0, Math.min(1, pose.tuck || 0));
  right.position.z -= 0.027 * pump * room;
  right.position.y += (-0.014 * pump + 0.014 * breath - 0.019 * fatigue) * room;
  right.rotation.z += (0.048 * pump - 0.035 * fatigue) * room;
}

// Angular offsets (radians) shared by the local beam and observed lamp.
// The world lamp derives its beam from its own animated lens, not a second clock.
export function lampEffort(pose, tuck = pose?.tuck || 0) {
  const { pump = 0, breath = 0, fatigue = 0 } = pose || {};
  const room = 1 - Math.max(0, Math.min(1, tuck));
  return {
    x: 0.009 * pump * room,
    y: (0.015 * breath - 0.022 * fatigue - 0.012 * pump) * room,
  };
}
