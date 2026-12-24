# NOIR 0.16.36 · Release qualification and operator handoff

This revision retains the hotel, gameplay, assets, graphics and private room protocol from [0.16.35](REVIEW-v01635.md). Its focus is proving the intended private game works from a fresh checkout, through the full match lifecycle and across multi-room load, without claiming human balance or public readiness.

## Implementation

- A repeatable GitHub Actions qualification workflow defines clean-install, simulation, browser, container and optional development-tool jobs. It builds the production client, checks the generated portable server, runs both game outcomes, and separates Chromium and container results from the local Node suite.
- A disposable portable-room runner starts a local server, checks readiness and runs the six-client room exercise without requiring a second terminal or real access credentials.
- The full five/six-seat objective route now checks identical anonymized debriefs and a prepared rematch with rotated roles and reset objective/capture/energy state. The two-seat victory runner uses normal sequenced input through actual sockets to capture the last investigator, report the Silencer win and exercise host-only restart.
- The stress runner supports two to sixteen rooms and 15–600 seconds of active load, reports application payload throughput and sampled process resources where available, checks aggregate health counters and accepts an optional simulation-frequency floor. It always launches a separate loopback-only server and strips hosted access configuration.
- [Qualification and operator handoff](QUALIFICATION.md) documents reproducible tests, capacity measurement, rollback and key rotation, alongside the [release checklist](RELEASE-CHECKLIST.md). The group log accepts compatible 0.16.32–0.16.36 reports.

## Local verification

- All 370 deterministic Node tests passed. The automatic portable smoke runner passed with six clients.
- Production Vite build and portable generation passed; the generated portable server and third-party notice are unchanged. Existing large Three.js chunk warning remains.
- Sixteen deterministic balance routes passed, including the two variants of the courtyard pursuit across both first gates and both seat counts.
- Four real loopback five/six-player routes passed: 53.24/59.80 seconds simulated without pursuit and 67.64/74.20 seconds with a scripted capture. Each reached three records, rooftop transmission, three escapes, identical debriefs and a clean rematch. These are not human win-rate measurements.
- The two-seat capture victory, matching debrief and host-only rematch passed.
- Native TLS tests passed with six authenticated WSS clients each against source and portable server. All four latency scenarios passed (0/80/160/240 ms injected RTT; 279 ms torch consensus at 240 ms).
- Isolated loopback load passed the 22 Hz floor: eight rooms, 44 clients, 61.03 seconds, 65,586 inputs and 65,671 snapshots; all final acknowledgements, no rejected or kicked clients, isolated rooms and successful pause/resume. Unaffected-room rate 24.45 Hz; input-to-ack median 31.7 ms, p95 46.3 ms; peak sampled server RSS 74.8 MiB and lifetime-average CPU 20.9% of one logical core. Application-payload throughput 26.04 Mbit/s outbound snapshots and 1.11 Mbit/s inbound inputs.
- A second 61-second test with competing local regression workloads passed functional invariants but ran at 17.81 Hz; it did not meet the intended capacity threshold. This demonstrates why capacity must be measured on the intended host, not assumed from admission limits.
- Optional hotel development tools verified 37 placements, 14 props and collision/approach checks using previously installed locked dependencies.

See the release reports in [reports/v01636](../reports/v01636).

## Remaining qualification

The automated workflow is a definition of gates, not evidence of a successful runner. The offline clean-install attempt still fails on an uncached yallist 3.1.1 package, and the unchanged locked dependencies from the previous build were reused locally. The Chromium launcher exists but its executable is missing; the hosted and 50 historical Playwright cases were listed, not executed. Docker and Caddy are unavailable in this environment. The previous animation review's visual limitations remain.

No live host, domain, public certificate, deployed proxy or independent network pair has been provisioned. Full 15-minute human matches, hardware rendering/input/audio tests, real TLS/proxy load, measured production capacity and long operational endurance remain open. Accounts, public matchmaking, persistent progression, voice chat, horizontal scaling and visibility-aware anti-cheat are separate scope decisions, not prerequisites for the private-room design.
