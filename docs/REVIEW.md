# NOIR 0.16.39 · Hotel awareness, multiplayer integrity and presentation

The [public lobby checks](../reports/public-lobby.md) cover keyless play, room invitations and operator protection.

The [Lite and Full review](../reports/lite-full/README.md) compares six-seat rendering costs and movement across both graphics modes. The [Fast renderer review](../reports/fast/README.md) includes a one-minute six-seat benchmark and moving samples from bot and private matches. The earlier [frame pacing review](../reports/render-45-60.md) covers the 60 FPS ceiling, measured rendering costs and physical-device checks still needed.

Building on [0.16.38](REVIEW-v01638.md), the shared controller adds directional and blackout-sensitive sight, sound investigation, short evasive routes, gate choice and shutter replanning. See [BOTS.md](BOTS.md).

The server now applies rolling per-seat checks and restricts the information sent to the Silencer about fully hidden investigators. See [FAIR-PLAY.md](FAIR-PLAY.md) for limits and consequences.

The lobby has a revised type scale, clearer room controls, six occupancy marks and distinct AI seats. Desktop play has a contrast panel behind the objective and resources. The README shows fresh production screenshots and recordings from both roles.

## Checks

All 393 Node tests passed. The portable build, six-client smoke, five- and six-seat guest room and basement routes, and authenticated source and portable TLS tests passed. The existing large Three.js bundle warning remains. See [reports](../reports/v01639).

Chromium 158.0.8127.0 ran with WebGL 2 using the optional Linux runner. Eight targeted production browser tests and two hosted browser tests passed. The mixed-room test now waits for the server to confirm its checkbox change. All 28 focused bot, awareness, room and integrity tests passed on this follow-up. See [capture notes](CAPTURE.md). Physical phones, human balance and public deployment remain unverified.
