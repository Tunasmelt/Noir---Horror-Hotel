# Private multiplayer release qualification

The builds and room server are complete for the intended private two-to-six-player game. A public launch is a separate operational qualification, not an automatic consequence of pushing GitHub.

## Code and release gate

- [x] Authoritative movement, interactions, match clock, role assignment, objectives and results.
- [x] Private rooms, invite links, six seats, pause/resume and reconnect expiry.
- [x] Validated input, sequence checks, rate and connection ceilings, isolated rooms.
- [x] Hosted HTTPS/WSS access, shared group key, secure expiring sessions, logout and session-bound reconnect.
- [x] Production build and portable server. Local LAN mode remains supported.
- [x] Deployment configuration, operator documentation and privacy-conscious health metrics.
- [x] Host-enabled private-room AI fill and server-side roster, preparation, reconnect and capacity checks.
- [x] Local bot rounds with both human roles, selectable difficulty and one to five AI players; deterministic simulation coverage.
- [x] Optional password-protected operator console with verified server-side authorization, room controls and separate player/admin sessions.
- [ ] Browser and human playtests of bot matches and the administration dashboard.
- [x] Repeatable clean-install, browser, container, route/rematch and load qualification workflow defined.
- [ ] Automated hosted browser and full historical browser checks on a machine with Chromium.
- [ ] Fresh dependency install and container build on a network that can pull npm packages and images.

## Deployment gate

- [ ] Assign a live host and domain; provision valid TLS and firewall rules.
- [ ] Deploy a single Node instance with the shared secret, test container health and restart.
- [ ] Verify invitation, login and WSS room join from two different networks.
- [ ] Verify invalid access, revocation, reconnect, failed join and restart notice over the real deployment.
- [ ] Measure host CPU, RAM, bandwidth, latency and error rates; set capacity below measured saturation.
- [ ] Exercise multiple full 15-minute rounds and a longer multi-room endurance session.
- [x] Document rollback, key rotation and capacity procedures for the host ([QUALIFICATION.md](QUALIFICATION.md)).
- [ ] Rehearse rollback and key rotation on the actual deployment.

## Human game gate

- [ ] Five- and six-person sessions with actual players, including a round as the Silencer.
- [ ] Real Android and desktop hardware: Full/Lite render, controls, audio and sustained frame pacing.
- [ ] Record round reports, route choices, disconnects and observed balance issues; resolve release blockers.
- [ ] Decide whether any additional public features are required. Accounts, public matchmaking, persistent match history, voice chat, horizontal scaling and a visibility-aware anti-cheat protocol are not included in the private-game scope.

Use [the deployment guide](DEPLOY.md), [playtest guide](PLAYTEST.md), [server configuration](SERVER.md), and [current review](REVIEW.md). Do not label the game a publicly qualified 1.0 release until the relevant deployment and human-device gates have evidence.
