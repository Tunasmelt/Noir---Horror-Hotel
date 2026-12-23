# NOIR 0.16.34 · Authenticated private online hosting

This release consolidates the remaining repository-side private-game hosting work. It preserves the hotel, match rules, role rotation, graphics and LAN mode. Players on different networks will be able to join the same private game once the operator provides a live host and a working HTTPS origin.

## Implementation

- Optional shared-key access gate for hosted mode. It requires the exact public HTTPS origin and a strong operator-generated secret; the default LAN configuration does not require authentication.
- Random, expiring, bounded server-side browser sessions with Secure/HttpOnly cookies, explicit logout, restricted origin/Host and bounded login attempts. Room upgrades require valid authenticated sessions in hosted mode; a leaked room resume token cannot attach to a different signed-in session. Logout and session expiry close live sockets and release their seats.
- Native HTTPS/WSS option with PEM certificate and key files, or TLS termination at a reverse proxy. The Docker/Caddy configuration exposes only the proxy, uses a mounted secret, health check and non-root app process. The optional detailed room health endpoint remains private.
- Clean server shutdown with a restart message. Rooms and access sessions remain temporary and cannot survive a server restart.
- Anonymous round export is versioned 0.16.34; the offline log accepts compatible v0.16.32 and v0.16.33 exports too.

See [deployment guide](DEPLOY.md), [operator settings](SERVER.md), [previous review](REVIEW-v01633.md), and [release qualification checklist](RELEASE-CHECKLIST.md).

## Verification

- Production Vite build and portable launcher generation passed; the existing large Three.js bundle warning remains.
- All 364 Node tests passed, including five new hosted-access tests and the previous nine server hardening cases.
- Direct HTTPS/WSS integration passed against both the source and bundled server, verifying a transient loopback CA/certificate rather than disabling TLS validation. It checked the login gate, protected game assets, six independently authenticated WSS players per server, authoritative acknowledgement, session-bound reconnect, logout revocation and graceful SIGTERM.
- Six-client LAN smoke test passed against the portable launcher.
- Six-client injected latency scenarios passed at 0, 80, 160 and 240 ms RTT; torch consensus at 240 ms was 279 ms. These are loopback simulations.
- The extended LAN transport run passed: 44 clients across eight rooms for 61 seconds, 65,268 inputs and 65,883 snapshots, valid isolated state, a resumed seat, and all final acknowledgements. Input-to-ack median 23.1 ms, p95 41.6 ms, p99 48.7 ms and max 121 ms. Unaffected room frequency 24.56 Hz against nominal 25 Hz. This is not a measured internet capacity or full-match endurance test.
- The new hosted browser scenario parses and is listed by Playwright. No Chromium executable was available for this release and the browser download was blocked by the network proxy. The browser scenario and historical browser suite were not executed; the six focused browser scenarios passed in v0.16.33 before the access UI changes.
- Offline clean installation failed because the npm cache lacks yallist 3.1.1. The unchanged locked dependency versions from the previous release were reused. Docker and Caddy are unavailable in this environment; compose YAML and service port/secret structure were checked but not the actual container image or public reverse proxy.

See [release reports](../reports/v01634).

## Remaining release qualification

No host, domain, public certificate, DNS record or public URL has been provisioned. The deployed internet route, real mobile and desktop devices, five- and six-person human playtests, full-match endurance and measured production resource limits remain to be verified. The access gate is a shared private-group credential, not individual identity or public matchmaking. It does not prevent sharing the group key. Simulation authority and authenticated resume reduce some cheating risks, but shared snapshots still contain player state and a visibility-aware anti-cheat protocol is not implemented. Persistent accounts, match history, voice chat, horizontal scaling and formal security/DDoS assurance are outside this private build. See the release checklist before declaring 1.0.
