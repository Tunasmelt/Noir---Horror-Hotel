# NOIR 0.16.39 · Hotel awareness, multiplayer integrity and presentation

Building on [0.16.38](REVIEW-v01638.md), the shared controller adds directional and blackout-sensitive sight, sound investigation, short evasive routes, gate choice and shutter replanning. See [BOTS.md](BOTS.md).

The server now applies rolling per-seat checks and restricts the information sent to the Silencer about fully hidden investigators. See [FAIR-PLAY.md](FAIR-PLAY.md) for limits and consequences.

The lobby has a revised type scale, clearer room controls, six occupancy marks and distinct AI seats. Desktop play has a contrast panel behind the objective and resources. The README links a silent 23-second edit of earlier in-engine recordings. It does not demonstrate the new UI or AI.

## Checks

All 393 Node tests passed. The portable build, six-client smoke, five- and six-seat guest room and basement routes, and authenticated source and portable TLS tests passed. The existing large Three.js bundle warning remains. See [reports](../reports/v01639).

Chromium was unavailable locally. The new Playwright showcase test saves lobby and gameplay screenshots to the browser job's test output when run with Chromium. Visual layout, phone controls, AI balance with humans and live hosting remain unverified. Existing dependencies were reused.
