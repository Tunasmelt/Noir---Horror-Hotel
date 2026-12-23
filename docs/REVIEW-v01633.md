# NOIR 0.16.33 · Private multiplayer server hardening

The private playtest now limits room and seat creation and protects the authoritative simulation from malformed or excessive control traffic. The gameplay problem is that one misbehaving connection or abandoned lobby should not consume resources indefinitely or interrupt unrelated groups. The room, roles, match mechanics and graphics are unchanged.

## What changed

- Bounded room, seat and transport admission; reconnect reservations count against capacity but a valid resume does not require a new seat.
- Browser origin checks, exact room request paths, bounded TCP-peer and global handshake rates. Origin-less native tools remain supported; this is not authentication.
- Validated text-only JSON inputs, finite aim, bounded controls and sequential input replay protection. Arbitrary player state cannot be injected via the control channel.
- Per-seat packet rate budget includes ping/pong frames; repeated malformed input and excessive rate remove the offending seat immediately, without stranding the room in a reconnect wait.
- Idle lobby expiry, slow-consumer backpressure, shutdown cleanup and opt-in aggregate health metrics with no player or room identifiers.
- The same server protections are bundled in the portable launcher. The standalone session log and current round report now use the 0.16.33 build label.

See [server operation](SERVER.md) for exact ceilings, configuration, close codes and deployment caveats. See [previous review](REVIEW-v01632.md) for the debrief and [test guide](PLAYTEST.md) for private players.

## Verification

- Production client build and portable server regenerated successfully. Existing large-chunk warning remains. The build used the prior release's installed dependency versions; no package dependency changes. A fresh offline install was not verified because the cache previously lacked a package.
- All 359 Node tests passed after generating dist, including nine new protocol/admission tests. These exercise real socket room and seat limits, reservation resume, origin and upgrade limits, lobby expiry, host-only start, stale input, malicious payload rejection and ping flooding.
- Five focused production browser tests passed, including the phone lobby join, winning and interrupted debrief, offline report import and a real departure during preparation. The additional two-browser Lite journey passed in 37.1 seconds: real join, start, forced reconnect preserving role and seat, movement/aim/stance/torch/stamina, and interrupted-round debrief on leave. All six focused browser cases used software rendering.
- Six-client smoke test passed against the portable server. All players shared changes to role, movement, aim, torch, vault, bell, telephone, kitchen door, alarm, lift and generator.
- Simulated RTT 0/80/160/240 ms exercises passed. Torch consensus at 240 ms was 272 ms, not a measurement of actual remote internet conditions.
- Eight rooms / 44 concurrent scripted clients ran for 17.99 seconds with 18,633 inputs and 18,548 received snapshots, isolated identities, valid state, reconnect, movement and all final acknowledgements. Median input-to-ack was 22 ms (p95 46.5 ms); maximum 339.2 ms. Unaffected-room frequency was 23.46 Hz against a nominal 25 Hz. This is a short loopback load check, not a hosting capacity benchmark.
- The portable health endpoints returned the expected non-cached data; production detail endpoint returned 404 with the default settings.
- Evidence: [release reports](../reports/v01633).

## Remaining work

This is not a public production release. No hosted TLS/WSS endpoint, authentication, discovery, account storage, persistent matches, distributed state, formal security audit, or DDoS guarantees are added. The server is still single-process and temporary invite codes are not access control. Client snapshots still include all player state; robust anti-cheat needs a visibility-aware protocol. Slow-consumer cutoff was implemented but not separately load-tested against intentionally stalled sockets. Default capacity settings are ceilings only, not measured safe player counts. Real Android and desktop hardware, actual internet links, a long endurance run and human five- or six-person playtesting remain required. Only targeted browser scenarios were rerun; historical full browser and optional tool suites were not rerun. Older versioned round report imports still require their corresponding offline log.
