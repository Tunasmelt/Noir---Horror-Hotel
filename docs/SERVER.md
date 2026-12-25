# NOIR · Private room server (0.16.39)

Run `npm ci && npm run build && npm start`, or use the regenerated portable `node play.mjs` launcher with the bundled client. Node 22.12+ is required. The server is authoritative for simulation and serves HTTP and WebSocket traffic from one process. Invite codes are for trusted playtests, not authentication. The optional hosted access gate authenticates the group before admitting a seat. See [deployment](DEPLOY.md).

## Operator configuration

| Environment variable | Default | Accepted values |
| --- | --- | --- |
| PORT | 3000 | Listening port |
| NOIR_MAX_ROOMS | 64 | 1–512 |
| NOIR_MAX_SEATS | six times the room limit | 2 to six times the room limit |
| NOIR_MAX_BOTS | min(30, five times the room limit) | 0 to five times the room limit |
| NOIR_LOBBY_IDLE_MS | 1800000 (30 minutes) | 1000–86400000 |
| NOIR_ALLOWED_ORIGINS | empty | Comma-separated exact HTTP(S) origins, no trailing slash |
| NOIR_HEALTH_DETAIL | 0 | 0 or 1 |

Capacity is an admission ceiling, not a performance rating. Reconnecting seats reserve capacity during the existing grace period. Idle lobbies and completed rounds expire after the configured time without a roster change; active rounds do not expire on this timer. A new round resets the lobby idle window.

The room endpoint accepts only six-character uppercase alphanumeric room codes and an optional exact create query. Browser requests must originate from the same Host or an explicitly allowed origin. Native clients without Origin remain supported. Origin checks do not authenticate players. Rate limits apply to the TCP peer address, not forwarded headers: 32 upgrades/sec per peer (128 burst), 64/sec globally (256 burst). The address table is bounded and expires idle entries. The peer behind a reverse proxy may be shared by all players; limits must be considered when planning deployment.

Packets are text JSON, at most 512 bytes. Only defined control/input fields and bounded value types are accepted. The exact host-only lobby control packet is `{"fillBots":true,"difficulty":"normal"}` (or false, with easy/normal/hard difficulty); it never accepts client-controlled actor IDs. The server ignores stale sequenced inputs and does not apply movement during preparation, pause or ended rounds. Each seat has 80 packets/sec (120 burst), including ping/pong control frames. The [rolling integrity check](FAIR-PLAY.md) removes seats for sustained malformed or replayed traffic. A separate transport limit removes excessive senders. Slow consumers skip snapshots at 32 KiB buffered and are terminated after ten seconds of continuous backpressure.

## Optional administration

Set a separate strong admin password with NOIR_ADMIN_PASSWORD_FILE (or NOIR_ADMIN_PASSWORD), then open /admin. It is disabled by default; LAN administration is direct-loopback only, hosted administration requires the configured HTTPS origin. The [administrator guide](ADMIN.md) covers setup and controls. Solo bot matches remain local. In private rooms, host-enabled bot fill allocates the missing actors at round start; AI has a separate global capacity ceiling and does not use socket or human-seat slots. The /admin dashboard shows active AI seats. Preparation, disconnect grace and operator pauses freeze bot simulation alongside the humans. See [BOTS.md](BOTS.md).

## Health and operation

`GET /health` returns a simple readiness response without caching. If enabled, `GET /health/rooms` exposes aggregate room, active round, seat, reservation, transport, capacity and rejection counters. It contains no room codes, player IDs, reconnect secrets or addresses. Restrict the optional endpoint to operators at the reverse proxy; it has no built-in authentication. Counters reset with the process. Close codes 4006–4009 distinguish expiry, capacity, rate and invalid packets.

## Hosted access

Set `NOIR_PUBLIC_ORIGIN` to the exact HTTPS origin and exactly one of `NOIR_ACCESS_KEY` or `NOIR_ACCESS_KEY_FILE`. With these settings, the server binds to 127.0.0.1 by default; set `NOIR_BIND_HOST` explicitly for an isolated container network. Set both `NOIR_TLS_CERT_FILE` and `NOIR_TLS_KEY_FILE` for direct TLS, otherwise terminate TLS at a trusted proxy and do not expose the Node port. Without any hosted access settings, trusted LAN behavior is unchanged.

The gate uses a shared random key, a bounded in-memory table of up to 2,048 random sessions, 12-hour expiration, and Secure/HttpOnly/SameSite=Lax cookies. Login and logout require the configured Origin and Host. Login attempts are limited per TCP peer (1/sec, 20 burst) and globally (2/sec, 40 burst). Login bodies are limited to 1 KiB. Hosted room upgrades require the exact Origin, Host and valid cookie; reconnects also require the original authenticated session. Logout or expiry removes that session's seats and interrupts affected rounds, without a reconnect reservation. Guest links contain a temporary bearer pass in the URL fragment. Keep links private. Only the current host with a full session can generate a pass. Replacing it invalidates the previous pass for future admissions. Each pass allows five redemptions within ten minutes while the issuing host remains in the open lobby. Redemption grants a session limited to the original room instance plus game assets and solo modes. It does not reserve a seat. Closing the room expires guest access. No host key, admin password or reconnect credential is shared. Restart revokes all sessions.

SIGINT/SIGTERM drains rooms, rejects new upgrades and sends a restart notice. Active rounds cannot survive a process restart.

## Deployment limits

Use LAN mode only on trusted networks. Hosted access and TLS setup are implemented for private internet games, but an actual host, valid public TLS certificate or proxy, monitored resource limits, operational recovery and real-device/network load testing remain operator tasks. This single-process design does not preserve matches across a restart or support horizontal scaling. Client snapshots include shared player state: server authority is not equivalent to complete anti-cheat or hidden-state protection. The limits reduce common misuse but do not guarantee DDoS protection or a formal security audit.
