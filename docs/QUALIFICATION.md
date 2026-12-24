# NOIR · repeatable release qualification

NOIR is an ephemeral private two-to-six-player horror game. These checks exercise its actual game code and transport without making claims about human balance, physical-device rendering, or a public deployment.

## Automated gate

The [GitHub qualification workflow](../.github/workflows/qualification.yml) runs on main pushes, pull requests and manual dispatch. It uses four independent jobs:
- **Simulation:** clean locked installation, production/portable build, portable reproducibility, deterministic tests, scripted balance, six-seat portable smoke, native HTTPS/WSS, latency injection, objective routes with and without a capture, and extended eight-room load.
- **Browser:** clean install, production build, install Chromium with system dependencies, hosted access and the full historical Playwright suite. Software WebGL and touch emulation do not establish real phone GPU performance.
- **Container:** clean production image build, Compose config validation using a disposable generated secret, non-root container, health endpoint, six-seat LAN smoke against the image and graceful stop. A public Caddy certificate, DNS and reverse-proxy WSS still need a real host.
- **Optional tools:** independently install and test the local hotel MCP tooling. It is development-only and is not needed to host or play.

The CI load gate requires at least 22 Hz in the unaffected room; a slower run is not a capacity pass. The manual dispatch inputs allow the loopback load stage to run up to ten minutes and sixteen rooms. Inspect each job for the exact commit you plan to release. A workflow definition or queued run is not a successful run. Do not treat a failed/unavailable job as passed. Browser failure artifacts may contain temporary test state, not real-player data.

## Local checks

From a clean checkout:

```sh
npm ci
npm run portable
npm test
npm run test:balance
npm run test:rooms:auto
npm run test:hosted
npm run test:latency
npm run test:routes
npm run test:victory
NOIR_PURSUIT=1 npm run test:routes
SOAK=1 npm run test:stress
npx playwright install chromium
npm run test:hosted:browser
npm run test:browser
npm ci --prefix mcps/hotel
npm test --prefix mcps/hotel
```

The route runner uses real loopback WebSockets and normal movement/action rules for five- and six-seat rooms, three record awards, transmission, and a majority escape. It verifies all original participants receive identical anonymous debriefs and that a prepared rematch rotates roles and resets resources. The pursuit variant includes a capture. The separate two-seat victory runner verifies a real Silencer win, matching debrief, host-only rematch and role rotation. It does not predict team win rates. The 15-minute timeout cases in the deterministic suite advance simulation time rather than waiting wall-clock time.

## Measure host capacity safely

Run only on a disposable **local** game instance on the proposed host, not on a public or occupied service. The runner starts its own isolated loopback Node process and never uses production access credentials.

```sh
npm run build
SOAK=1 npm run test:stress
STRESS_ROOMS=12 STRESS_SECONDS=180 STRESS_MIN_HZ=22 npm run test:stress
STRESS_ROOMS=8 STRESS_SECONDS=600 STRESS_PORT=3498 npm run test:stress
```

| Setting | Default | Supported |
| --- | --- | --- |
| STRESS_ROOMS | 8 | 2–16 rooms, alternating 5/6 seats |
| STRESS_SECONDS | 18 (61 with SOAK=1) | 15–600 seconds |
| STRESS_PORT | 3498 | 1024–65535, unused loopback port |
| STRESS_MIN_HZ | 0 (report only) | 0–25, optional unaffected-room minimum tick rate |

Each run verifies isolation, player state, pause/rejoin, valid room health counters, no rejected/kicked/slow clients, and final input acknowledgements. It reports snapshot gaps and input-to-ack percentiles, unaffected room simulation Hz, application-payload throughput (not network wire bytes), and, when POSIX ps is available, sampled peak resident set and final lifetime-average server-process CPU (100% represents one logical core). The driver and server share the same machine. These measurements are not proof of maximum capacity, a real TLS/proxy load test, or physical-device performance.

Use a series of increasing loads, with multiple ten-minute runs and actual full-length rounds, while also observing container CPU, memory and network limits. Select an admission ceiling below the highest sustained acceptable load; repeat under internet conditions and monitor errors. The provided 8-room/48-seat container configuration is a starting ceiling, not rated capacity.

## Full match on the live deployment

The [live match workflow](../.github/workflows/live-match.yml) starts only by hand. Save the group key as the `NOIR_ACCESS_KEY` repository secret, then choose Actions, NOIR live match, Run workflow. Update the secret when the key is rotated and the address in the workflow if the host changes.

Six scripted players sign in and stay for a full 15-minute round. One drops five minutes in and must regain the same seat. The run then requires a timeout win for the Silencer, one identical debrief for all six, a rematch with a rotated role, no unexpected disconnects, and a match clock of at least 95% real time. It occupies one room and six seats; avoid running it during a real session.

All six players connect from one runner. This does not test separate home networks, rendering, phones or balance. The same check runs from any machine with direct network access:

```sh
NOIR_URL=https://noir.example.com NOIR_ACCESS_KEY=... npm run test:live
```

## Operator handoff and rollback

1. Record the current deployed Git commit, image ID (docker compose images), domain, and date separately from any credentials. Keep the known-good image until the new release passes smoke checks.
2. Notify the group and wait until active rounds end. A server restart interrupts a round and revokes all access sessions. Back up the deployment configuration and secret file separately with restricted permissions; do not copy them into CI or Git.
3. Deploy the new commit with the existing protected key file in place. Check health, authentication, a six-seat room join, reconnect, logout, and recovery from a failed join on two independent networks. Record status without cookies or invite codes.
4. If the new build fails, return to the recorded commit and rebuild (or restore the known-good image through your service manager). Verify health and live WSS again. Keep certificate volumes; do not use compose down -v for routine rollback.
5. For key rotation, notify players, generate a new strong key in a protected temporary file, set its owner and permissions as described in DEPLOY.md, replace the mounted file, then recreate the app service. Verify old key denial/new key admission. Existing active matches and sessions cannot survive this restart. Share the new key directly with trusted players.

Human playtest and external deployment gates are tracked in [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md) and [PLAYTEST.md](PLAYTEST.md).
