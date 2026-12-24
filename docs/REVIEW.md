# NOIR 0.16.37 · Local bot matches and private administration

This release extends the private-room game from [0.16.36](REVIEW-v01636.md). The hotel, objectives, character assets and core multiplayer rules are retained.

## New game mode

- Play with bots: one human, one to five AI opponents or teammates, selectable role and Easy/Normal/Hard.
- Local fixed-step full rounds use the normal authoritative gameplay rules, collisions, interaction prompts, captures, rescue, records, lifts, radio and escape. AI follows a geometric navigation graph through the actual hotel.
- Normal character animation, HUD, match clock and round results are shared with the multiplayer presentation. Bot reports explicitly identify their mode and are excluded from human group statistics.
- See [BOTS.md](BOTS.md) for controls, AI scope and limitations.

## Private administrator console

- Optional server-rendered dashboard at /admin, disabled until a separate strong password is configured. No default credential or lobby link.
- Current admission, process health, rooms, ephemeral seats and objective status; operator pause/resume, end round without a winner, remove seat, close room and admission controls; bounded audit history.
- Separate HTTP-only sessions, fixed-size time-safe password comparison, rate limits, expiry, exact origin checks, no-store and content security policy. Cleartext admin is restricted to direct local loopback; hosted mode requires the configured HTTPS origin.
- See [ADMIN.md](ADMIN.md) for secret-file setup, hosted configuration, operational effects and limitations.

## Local verification

- 380 deterministic Node tests, including six bot cases and four administration cases, passed.
- Production client and portable server built successfully; the existing large Three.js chunk warning remains.
- Six-client portable room smoke and four simulated latency scenarios (0/80/160/240 ms RTT) passed.
- Native HTTPS tests with six authenticated WSS clients each checked both source and portable servers, including independent administrator authentication.
- Browser test definitions were expanded for bot mode and admin navigation, but Chromium is unavailable here. The definitions were listed rather than executed.

See [reports/v01637](../reports/v01637) for test output.

## Remaining qualification

The AI is scripted rather than learned. Human difficulty balance, extended browser and device playtests, graphics/animation inspection in bot matches and admin dashboard browser interaction remain unverified. The console is a single-process private operator tool, not a persistent account system; it has not undergone an independent security audit. A fresh dependency installation, container build, live HTTPS deployment and production capacity qualification are still outstanding, as documented in the [release checklist](RELEASE-CHECKLIST.md).
