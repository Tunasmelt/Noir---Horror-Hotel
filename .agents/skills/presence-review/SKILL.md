---
name: presence-review
description: Check the camera body, turns, remote poses and environmental response in NOIR.
---
Run node --test tests/body.test.js tests/pads.test.js tests/features.test.js tests/pivot.test.js tests/traces.test.js tests/witness.test.js. Check the downward camera at rest, sprint, crouch and an interrupted turn. Keep cropped geometry private to the local rig. Verify that a second browser receives the current player pitch and action sequence. Do not interpolate across an award, interrupted gesture or changed role. Check the visible lens and the actual local beam separately. Rebuild the character exports and use node tools/check-presence.js. See docs/VISUALS.md for capture commands. Keep scripted render observations distinct from a network test and a human playtest.

For 0.9.6 include tests/observer.test.js. Put two lamps in the same corridor, walk past one another, face the wall, hide and switch off. Check that only the selected observer light casts shadows. Compare with Lite. Watch a battery and a record from a second account during contact and interruption. Keep the extended inspection private. Confirm weather advances with the practice clock and stops flashing with reduced motion.

For 0.9.7 use tests/field.test.js, tests/reach.test.js and the two witness commands in docs/VISUALS.md. Check all five remote owners in Full, one stable owner in Lite, and the shadow origin after every shoulder shift. Verify the light disappears behind a closed door. Test the lift, receiver and generator over six sockets. Record actual device tests separately.

For 0.9.8 run the partner, cover, spacing and delay tests, then npm run test:latency. Compare both solo drills with the observer sequence in docs/VISUALS.md. Check both hiding directions, retargeting after interruption, search while entry is in progress, a blocked landing and shoulder clearance in the gallery. Use NOIR_EXTENDED=1 npm run test:rooms against a separate running game. Record synthetic delay apart from real network observations.
