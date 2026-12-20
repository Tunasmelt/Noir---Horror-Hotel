// Two sequential elapsed-time queries, never nested. Keep at most one pair
// in flight and never request results until both passes have completed.
export function gpuTimer(gl) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const unavailable = { read: () => ({ status: "unavailable", samples: 0 }) };
  if (!ext) return unavailable;
  const world = gl.createQuery(),
    hands = gl.createQuery();
  if (!world || !hands) {
    if (world) gl.deleteQuery(world);
    if (hands) gl.deleteQuery(hands);
    return unavailable;
  }
  const elapsed = ext.TIME_ELAPSED_EXT;
  let frames = 0,
    pending = false,
    invalid = false,
    samples = 0,
    discarded = 0,
    worldMs = 0,
    handsMs = 0;
  function collect() {
    if (!pending || gl.isContextLost()) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) invalid = true;
    if (
      !gl.getQueryParameter(world, gl.QUERY_RESULT_AVAILABLE) ||
      !gl.getQueryParameter(hands, gl.QUERY_RESULT_AVAILABLE)
    )
      return;
    pending = false;
    const a = gl.getQueryParameter(world, gl.QUERY_RESULT);
    const b = gl.getQueryParameter(hands, gl.QUERY_RESULT);
    if (
      invalid ||
      gl.getParameter(ext.GPU_DISJOINT_EXT) ||
      !Number.isFinite(a) ||
      !Number.isFinite(b) ||
      a <= 0 ||
      b < 0
    ) {
      discarded++;
      return;
    }
    worldMs += a / 1e6;
    handsMs += b / 1e6;
    samples++;
  }
  return {
    begin() {
      collect();
      if (
        pending ||
        frames++ % 15 ||
        gl.isContextLost() ||
        gl.getQuery(elapsed, gl.CURRENT_QUERY)
      )
        return false;
      gl.getParameter(ext.GPU_DISJOINT_EXT);
      invalid = false;
      gl.beginQuery(elapsed, world);
      return true;
    },
    endWorld() {
      gl.endQuery(elapsed);
    },
    beginHands() {
      gl.beginQuery(elapsed, hands);
    },
    endHands() {
      gl.endQuery(elapsed);
      pending = true;
    },
    read() {
      collect();
      return {
        status: samples ? "sampled" : "no valid samples",
        samples,
        discarded,
        ...(samples
          ? {
              worldMs: +(worldMs / samples).toFixed(2),
              handsMs: +(handsMs / samples).toFixed(2),
            }
          : {}),
      };
    },
    dispose() {
      gl.deleteQuery(world);
      gl.deleteQuery(hands);
    },
  };
}
