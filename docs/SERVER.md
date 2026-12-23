# NOIR · Private room server (0.16.33)

Run `npm ci && npm run build && npm start`, or use the regenerated portable `node play.mjs` launcher with the bundled client. Node 22.12+ is required. The server is authoritative for simulation and serves HTTP and WebSocket traffic from one process. Invite codes are for trusted playtests, not authentication.

## Operator configuration

| Environment variable | Default | Accepted values |
| --- | --- | --- |
| PORT | 3000 | Listening port |
| NOIR_MAX_ROOMS | 64 | 1–512 |
| NOIR_MAX_SEATS | six times the room limit | 2 to six times the room limit |
| NOIR_LOBBY_IDLE_MS | 1800000 (30 minutes) | 1000–86400000 |
| NOIR_ALLOWED_ORIGINS | empty | Comma-separated exact HTTP(S) origins, no trailing slash |
| NOIR_HEALTH_DETAIL | 0 | 0 or 1 |

Capacity is an admission ceiling, not a performance rating. Reconnecting seats reserve capacity during the existing grace period. Idle lobbies and completed rounds expire after the configured time without a roster change; active rounds do not expire on this timer. A new round resets the lobby idle window.

The room endpoint accepts only six-character uppercase alphanumeric room codes and an optional exact create query. Browser requests must originate from the same Host or an explicitly allowed origin. Native clients without Origin remain supported. Origin checks do not authenticate players. Rate limits apply to the TCP peer address, not forwarded headers: 32 upgrades/sec per peer (128 burst), 64/sec globally (256 burst). The address table is bounded and expires idle entries. The peer behind a reverse proxy may be shared by all players; limits must be considered when planning deployment.

Packets are text JSON, at most 512 bytes. Only defined control/input fields and bounded value types are accepted. The server ignores stale sequenced inputs and does not apply movement during preparation, pause or ended rounds. Each seat has 80 packets/sec (120 burst), including ping/pong control frames. Eight consecutive malformed messages or exceeding the rate removes the offending seat without a reconnect reservation. Slow consumers skip snapshots at 32 KiB buffered and are terminated after ten seconds of continuous backpressure.

## Health and operation

`GET /health` returns a simple readiness response without caching. If enabled, `GET /health/rooms` exposes aggregate room, active round, seat, reservation, transport, capacity and rejection counters. It contains no room codes, player IDs, reconnect secrets or addresses. Restrict the optional endpoint to operators at the reverse proxy; it has no built-in authentication. Counters reset with the process. Close codes 4006–4009 distinguish expiry, capacity, rate and invalid packets.

## Deployment limits

Keep this build on a trusted LAN or private access-controlled network. Public internet deployment still requires an HTTPS/WSS endpoint, reverse proxy hardening, access controls, monitored resource limits, operational recovery and real-device/network load testing. This single-process design does not preserve matches across a restart or support horizontal scaling. Client snapshots include shared player state: server authority is not equivalent to complete anti-cheat or hidden-state protection. The limits reduce common misuse but do not guarantee DDoS protection or a formal security audit.
