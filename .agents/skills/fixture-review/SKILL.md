---
name: fixture-review
description: Check NOIR furniture movement, sight lines and shared sound cues.
---
Read docs/SPEC.md and docs/HOTEL.md. Match pivot and contact coordinates across shared/props.js, shared/fixtures.js and src/engine/storage.js. Run node --test tests/fixtures.test.js tests/alarm.test.js tests/floor.test.js tests/lever.test.js. Check interruption, two simultaneous uses and duplicate snapshots. Verify the right-lift memo, the muted kitchen caption, the closing panel and cooldown in practice. Test wardrobe entry and search from separate seats. Rebuild the scene inventory with node tools/review.js audit on the running development server. Keep fixed furniture footprints clear of routes.

For 0.9.7 test two claimants on the telephone, cancellation during the reach, restart during blackout, camera power loss and one lift transfer per press. Check the spring return from both sides and place someone in the path before it closes. Run tests/stations.test.js and tests/reach.test.js.
