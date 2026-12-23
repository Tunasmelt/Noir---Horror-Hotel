# NOIR · The Hollow Hotel

Build an original first-person browser horror game for private groups. Start with README.md, docs/SPEC.md, docs/STRUCTURE.md and docs/REVIEW.md. Read the nearest AGENTS.md before editing a subsystem. The project workflows live under .agents/skills. Work directly on source. Regenerate dist with npm run build.

## Path from design to release

1. Name the player problem, room, role and failing case. Check docs/FEATURES.md and the asset catalogue before adding duplicates.
2. Define a simulation test with explicit units, failure cases and acceptance criteria. Keep React for the interface, Three.js for drawing and shared JavaScript for gameplay. The 25 Hz server owns match outcomes.
3. Implement one change at a time. Test normal, interrupted, low-motion and Lite paths. Report results and visual limitations before starting another mechanic.
4. For cast or hotel changes check docs/CHARACTERS.md and docs/HOTEL.md. Preserve attribution, the game scale in metres and all route tests. Include a rendered inspection from player height.
5. Run the release workflow and record test counts in reports. Update the review, controls and status as behavior changes. Keep previous release archives intact.

Local development uses Node 22.12+ and npm ci. No game process needs an assistant service, account, remote asset host or token. Keep credentials, node_modules, private settings, logs and playtest identifiers out of deliverables. Optional integrations are under plugins/ and mcps/. Use docs/REVIEW.md for honest scope, including work needing real players.

Map work starts from docs/ROADMAP.md and shared/north.js. Update the plan, route tests, scene survey and room ledger together. Keep scripted route timings separate from playtest balance with an active Silencer.

Map changes around Security also involve shared/foyer.js and shared/props.js. Test both door swing directions with a player at each shutter button. Run node tests/foyer-room.js for the two chase outcomes and node tests/route-room.js for full objective routes.

For guest changes use shared/guests.js and preserve the existing hiding indices. Run tests/guest.test.js and node tests/guest-room.js. Check that Swift faces the opposite way from Heron and that the occupied exit stays reserved during a search.

For service changes keep shared/serviceWing.js and the visible switches aligned. Run node tests/service-room.js for five and six seats and recheck both entrances after regenerating the Full inventory.

Basement geometry starts in shared/plant.js. Verify the area and landing checks in tests/plant.test.js and tests/spacing.test.js. Run node tests/plant-room.js for both group sizes and check emergency lighting with the torch off.

For exterior changes run node tests/route-room.js and NOIR_PURSUIT=1 node tests/route-room.js. Keep the inner paths beside the fountain passable. Check radio contact, both threshold prompts and the reduced-motion gate state. Inspect frames 1210 and 1310 for silhouette contrast.

For whole-hotel changes run node --test tests/survey.test.js tests/finale.test.js after refreshing the inventory. Compare the actual geometry with the walkable grid. Inspect tour frames 1908 and 2008. Run node tests/latency.js and the production browser test for walking through the kitchen passage. Record device tests separately from simulated delay.

For first-frame changes run the production startup.spec.js browser tests, tests/ready.test.js, tests/transfers.test.js and node tests/latency.js. Check both qualities, a failed hand request and Leave before the first render. Keep simulated network results separate from device measurements.

For profiling and matchmaking changes run tests/profile.test.js, tests/budget.test.js, tests/rotation.test.js, tests/ready.test.js and the production performance.spec.js journey. Run npm run test:stress with port 3498 free. Set STRESS_PORT to select a different loopback port. Set SOAK=1 for the extended run. Keep exported metrics anonymous and distinguish rendering tests from transport tests.

For visibility changes run tests/renderBounds.test.js, then tools/render-cost.js and tools/wall-review.js against npm run dev. Use NOIR_URL to select a local origin and CHROMIUM_PATH for a custom browser. The renderer must still show actors' flashlight shadows when they leave the camera view. Check shared timeouts and opt-in team totals with tests/roundStats.test.js and tools/room-review.js.

For 0.16.4 run tools/wall-review.js for each combination of WALL_WIDTH=320 or 640 and WALL_QUALITY=lite or full against the development server. Require zero changed pixels for all 48 ground-floor views in each run. Keep both glass and metal window bars in the normal camera pass. Use tools/render-cost.js to cross-check the exported counters against WebGL draw submissions. Repeat npm run test:balance after route changes.

For 0.16.5 check tests/renderBounds.test.js, tests/gpuTimer.test.js and the phone report export. Run tools/render-cost.js with COST_QUALITY=lite and full against npm run dev. Run tools/beam-review.js with FRAMES set to a temporary directory on each revision. Compare all 125 PNGs before video compression. Keep scripted playback timing separate from browser FPS. Use SUSTAIN=1 for the extended room review.

For Gallery benchmark changes verify tests/benchmark.test.js and the production tests/benchmark.spec.js. Run the fixed-resolution tools/beam-review.js script against both revisions. Pass the resulting frame folders to node tools/compare-beams.js. Preserve the regular sphere test for the camera and the flashlight owner. Recheck switching the observer beam to a different player.

For remote flashlight changes run tests/beamChoice.test.js and tests/observer.test.js, then node tests/latency.js. With the development server running, execute node tools/pursuit-review.js with QUALITY=lite and QUALITY=full and separate FRAMES directories. Check the Gallery, blackout, switch, restore, off and close views. Preserve the one-beam Lite limit. Never use enemy coordinates to select a beam.

For moving handoffs, run tools/crossing-review.js in each quality with separate FRAMES folders. Check the normal-motion sequence and the reduced-motion pursuit-review.js poses. Verify actor shader hooks after any Three.js upgrade. The 12 and 17 metre spotlights are the current flashlights. Revisit the material filter if adding a long-range spotlight.

For doorway changes run tests/doorway.test.js and tests/foyer-room.js. With npm run dev active, run tools/doorway-review.js in Lite and Full using separate FRAMES directories. Check the beam origin at frame 39, occluded chase at frames 40–44 and the open approach. Recheck the fixed and moving Gallery cases. Keep audio sample paths independent of visibility rules used by the server.

For latch changes run tests/doorContact.test.js, tests/lever.test.js, tests/movement.test.js, tests/handling.test.js and tests/polish.test.js. Then run node tests/lever-room.js. Run tools/lever-review.js on the development server with QUALITY=lite or full and optional PORTRAIT=1. Use separate FRAMES directories. Inspect frames 11, 33, 57 and 79. Report pad projection separately from skinned contact.

For observer contact run node --test tests/observerDoor.test.js and node tests/lever-room.js. Run tools/observer-door.js against the development server in Lite and Full. Use BLOCK=1 to add a player in the swing path. Inspect the grip, release and return. Keep track of the difference between the received pose, a joint measurement and skin contact.

For teammate pickups run node --test tests/observerPickup.test.js tests/witness.test.js and node tests/pickup-room.js. Compare the first award frame and the return to the hip in both quality modes using tools/observer-collect.js. Check the world mesh as well as the hand. Preserve single ownership when a second Use was offered before the first executed.

For capture and rescue run node --test tests/partner.test.js tests/observerAssist.test.js tests/delay.test.js. Replay tools/observer-assist.js against the development server with separate FRAMES folders for Lite and Full. Check both arms at contact, the crouched target, lens emission during stow, and cancellation. Measure joint targets separately from skin intersections. Preserve server contact times and the single partner reservation.

For hiding and searches run node --test tests/observerCover.test.js tests/cover.test.js tests/fixtures.test.js tests/delay.test.js. Compare Room 102 with tools/observer-cover.js using separate FRAMES folders for Lite and Full. Check full entry, concealed hold, forced exit and a stale lit flashlight. Keep the searcher’s hand clear of the exit. Distinguish joint height from surface clearance.

For vault work run node --test tests/observerVault.test.js tests/movement.test.js tests/chase.test.js and node tests/latency.js. Record tools/observer-vault.js at both quality tiers. Check the hand targets against the physical tops, inspect the banker's lamp, ledger and bell as separate objects and distinguish boot mesh samples from joint distances. Repeat the blocked landing and fresh retry.

For first-person vault changes, run node --test tests/firstVault.test.js and replay tools/first-vault.js against the dev server. Check both counters in landscape and portrait, including reduced motion. Inspect rendered fingers separately from projected joint error.

For cover changes, run node --test tests/firstCover.test.js tests/cover.test.js and replay tools/first-cover.js against the dev server. Check the bed in both orientations, a wardrobe, a locker, a discovery, reduced motion and an interrupted search. Inspect the local torso and remote character separately.

For capture and rescue changes, run node --test tests/firstAssist.test.js tests/observerAssist.test.js tests/partner.test.js and replay tools/first-assist.js. Review contact, interruption and recovery from each side. Keep projected pads, remote joint distances and actual skin penetration separate in reports.

For sprint and recovery work run node --test tests/exertion.test.js tests/observerExertion.test.js tests/field.test.js tests/handling.test.js tests/pressure.test.js. Run tests/sprint.spec.js against the production build with Chromium. Inspect the lamp and free arm while travelling, at the winded stop, after recovery, and in portrait with reduced motion. Report joint samples separately from skin contact, software-rendered WebGL separately from physical-device performance, and socket simulations separately from human play.
