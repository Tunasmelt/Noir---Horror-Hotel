// Fixed-size millisecond histograms. One overflow bucket for long stalls.
function histogram() {
  const bins = new Uint32Array(5002);
  let n = 0,
    sum = 0,
    max = 0,
    over50 = 0;
  let draws = 0,
    calls = 0,
    triangles = 0,
    peakCalls = 0,
    peakTriangles = 0;
  return {
    add(ms, work) {
      if (
        work &&
        Number.isFinite(work.calls) &&
        Number.isFinite(work.triangles)
      ) {
        draws++;
        calls += work.calls;
        triangles += work.triangles;
        peakCalls = Math.max(peakCalls, work.calls);
        peakTriangles = Math.max(peakTriangles, work.triangles);
      }
      if (!(ms > 0 && Number.isFinite(ms))) return;
      n++;
      sum += ms;
      max = Math.max(max, ms);
      if (ms > 50) over50++;
      bins[Math.min(5001, Math.round(ms))]++;
    },
    read(frame = false) {
      if (!n) return { samples: 0 };
      let left = Math.ceil(n * 0.9),
        p90 = 0;
      while (left > bins[p90]) left -= bins[p90++];
      return {
        samples: n,
        ...(draws
          ? {
              work: {
                samples: draws,
                meanCalls: Math.round(calls / draws),
                meanTriangles: Math.round(triangles / draws),
                peakCalls,
                peakTriangles,
              },
            }
          : {}),
        p90Ms: p90,
        maxMs: Math.round(max),
        over50,
        ...(frame
          ? {
              fps: +((1000 * n) / sum).toFixed(1),
              seconds: +(sum / 1000).toFixed(2),
            }
          : {}),
      };
    },
  };
}
export function profile() {
  const frames = histogram(),
    ack = histogram(),
    sent = new Map(),
    areas = new Map(),
    periods = [histogram(), histogram(), histogram()];
  let prior,
    elapsed = 0,
    minPixels = Infinity,
    maxPixels = 0;
  return {
    interrupt() {
      prior = undefined;
      sent.clear();
    },
    frame(now, area, w, h, work) {
      const dt = now - prior;
      prior = now;
      minPixels = Math.min(minPixels, w * h);
      maxPixels = Math.max(maxPixels, w * h);
      if (!(dt > 0)) return;
      if (!areas.has(area)) areas.set(area, histogram());
      areas.get(area).add(dt, work);
      frames.add(dt, work);
      periods[Math.min(2, Math.floor(elapsed / 300000))].add(dt, work);
      elapsed += dt;
    },
    send(seq, time) {
      sent.set(seq, time);
      if (sent.size > 100) sent.delete(sent.keys().next().value);
    },
    ack(seq, time) {
      if (!sent.has(seq)) return;
      ack.add(time - sent.get(seq));
      for (const key of sent.keys()) {
        if (key > seq) break;
        sent.delete(key);
      }
    },
    read() {
      return {
        frames: frames.read(true),
        inputAck: ack.read(),
        minPixels: maxPixels ? minPixels : 0,
        maxPixels,
        areas: Object.fromEntries(
          [...areas].map(([name, h]) => [name, h.read(true)]),
        ),
        activeMinutes: {
          "0-5": periods[0].read(true),
          "5-10": periods[1].read(true),
          "10+": periods[2].read(true),
        },
      };
    },
  };
}
