// Monotonic token buckets, with a bounded and expiring address table. A
// remote address is the TCP peer, not an untrusted forwarded header.
export function bucket(perSecond, burst, initial = performance.now()) {
  let tokens = burst, last = initial;
  return {
    take(now) {
      tokens = Math.min(burst, tokens + Math.max(0, now - last) * perSecond / 1000);
      last = Math.max(last, now);
      if (tokens < 1) return false;
      tokens -= 1;
      return true;
    },
  };
}

export function upgradeGate({ rate = 32, burst = 128, globalRate = 64,
  globalBurst = 256, maxKeys = 1024, idleMs = 120000 } = {}) {
  const addresses = new Map(), global = bucket(globalRate, globalBurst);
  function sweep(now) {
    for (const [key, row] of addresses)
      if (now - row.last >= idleMs) addresses.delete(key);
  }
  return {
    allow(address, now = performance.now()) {
      if (!global.take(now)) return false;
      let row = addresses.get(address);
      if (!row) {
        if (addresses.size >= maxKeys) sweep(now);
        if (addresses.size >= maxKeys) return false;
        addresses.set(address, row = { limit: bucket(rate, burst, now), last: now });
      }
      row.last = now;
      return row.limit.take(now);
    },
    sweep,
    // Aggregate only; no addresses leave this module.
    get tracked() { return addresses.size; },
  };
}

export function allowedOrigin(origin, host, additional = new Set()) {
  // Non-browser tools use a WebSocket without Origin. This is not identity
  // verification; these sessions still encounter the same capacity limits.
  if (origin === undefined) return true;
  if (typeof origin !== "string") return false;
  try {
    const url = new URL(origin);
    return ["http:", "https:"].includes(url.protocol) && origin === url.origin &&
      (url.host.toLowerCase() === String(host || "").toLowerCase() || additional.has(origin));
  } catch {
    return false;
  }
}

export function rejectUpgrade(socket, status, reason) {
  socket.on("error", () => socket.destroy());
  socket.end("HTTP/1.1 " + status + " " + reason + "\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
}
