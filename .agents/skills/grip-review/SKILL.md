---
name: grip-review
description: Review first-person contact and transfer of props in NOIR.
---
Start with shared/gestures.js, shared/match.js, src/engine/grip.js, hands.js and viewRig.js. Identify acquisition, fingertip closure, authoritative transfer and return. Keep a single visible copy. Sample 16:9 and 393:820 at approach, grip and retreat. Measure projected error in tests/grip.test.js and inspect the rendered frame for thumb clipping and sleeve gaps. Check moving away before grip and another player winning the item. Verify the local flashlight remains clear of the centre and remote players see the correct state. Record any approximate contacts.

For a hold, follow src/engine/inspection.js and test the item after the server clears its gesture. Keep the source object hidden after award and the insert local to the collector. Exercise a tap, a long press, a drag with a second pointer, both angle limits, release and capture. Run tests/inspection.test.js and the two hold journeys in tests/app.spec.js. Check Full and Lite hand weights after rebuilding with node tools/hands.js. Refer to docs/VISUALS.md for the frame indices.

For 0.9.3 run node --test tests/contact.test.js tests/bell.test.js. Compare the signed clearance of the index and middle pads with the back of the object, in millimetres. Check that the first-person index pad follows the desk bell at full extension. Review frames 1218, 1223, 1226 and 1240. Check return from tiny pickups, unsupported lower digits and the visible cuff on both screen shapes.

For 0.9.4 run node --test tests/lever.test.js tests/support.test.js tests/tailoring.test.js. Inspect the lever from both sides and verify the light returns on a quick pickup, release or interrupted hold. Compare both item edges at maximum rotation on portrait and landscape canvases.

For 0.9.6 run node --test tests/grip.test.js tests/handling.test.js tests/pressure.test.js tests/inspection.test.js. Use the actual mount from pressure.js to check the switch. Sample the full skinned surface of each rig, separately from pad checks. Record residual proxy intrusion and note which times, angles, cuffs, triangles and fittings remain untested. Compare frames 1316, 1322, 1325 and 1329 with the same moving drawer pull. Check a vertical wardrobe handle separately.

For 0.9.7 compare a press with a wrap in tests/reach.test.js. Measure the last index joint separately from the middle grip joint. Inspect the moving wrist, knee bend, rear foot and torch clearance. Keep whole-skin contact claims separate from bone distances.

For first-frame changes run the production startup.spec.js browser tests, tests/ready.test.js, tests/transfers.test.js and node tests/latency.js. Check both qualities, a failed hand request and Leave before the first render. Keep simulated network results separate from device measurements.
