# Feature ledger

| Feature | Owner | Verification |
| --- | --- | --- |
| Private room bot fill | server/rooms.js, shared/bots.js, server/protocol.js | mixedRooms.test.js, bots.spec.js |
| Local bot matches | shared/bots.js, botNav.js, runtime.js, Play.jsx, main.jsx | bots.test.js, bots.spec.js |
| Password-protected admin console | server/admin.js, adminPage.js, rooms.js | admin.test.js, hosted.js, hosted.spec.js |
| Automated release qualification | .github/workflows/qualification.yml, tests/portable-room.js, tests/stress.js | npm run test:rooms:auto, test:routes, test:stress |
| Animation continuity and clearance | snapshots.js, actors.js, ik.js, secondary.js, interactionClearance.js | animationPolish.test.js, contact-report.js |
| Private hosted access and TLS | server/access.js, index.js, rooms.js, deploy/ | access.test.js, hosted.js, hosted.spec.js |
| Room server hardening | server/rooms.js, protocol.js, limits.js, config.js | serverHardening.test.js, smoke.js, stress.js |
| Controller, touch layout and frame pacing | gamepad.js, controls.js, quality.js | inputs.spec.js, tuning.test.js |
| Player preferences and sound | settings.js, Settings.jsx, mixer.js, sound.js, ambience.js | options.test.js, settings.spec.js |
| Inspection aim and captions | controls.js, grip.js, Play.jsx, styles.css | inspectionAim.test.js, app.spec.js |
| Portable hosting | tools/portable.js, main.jsx | localLobby.spec.js, smoke.js |
| Sprint and recovery | exertion.js, hands.js, scene.js, flashlight.js, actors.js, fieldLamp.js, tailoring.js | exertion.test.js, observerExertion.test.js, sprint.spec.js |
| Injured crawl and recovery | injury.js, crawl.js, actors.js, flashlight.js | injuryView.test.js, app.spec.js, tools/injury.js |
| First-person capture and rescue | firstAssist.js, assist.js, scene.js, hands.js, viewRig.js, flashlight.js | firstAssist.test.js, partner.test.js, tools/first-assist.js |
| First-person hiding and searching | firstCover.js, conceal.js, scene.js, body.js, hands.js, flashlight.js | firstCover.test.js, tools/first-cover.js |
| First-person vaults | firstVault.js, hands.js, viewRig.js, flashlight.js | firstVault.test.js, tools/first-vault.js |
| Remote vaults | vaultContact.js, actors.js, ik.js, snapshots.js | observerVault.test.js, latency.js, observer-vault.js |
| Hiding and searching | match.js, cover.js, snapshots.js, actors.js, ik.js, fieldLamp.js | observerCover.test.js, cover.test.js, observer-cover.js |
| Capture and rescue from a teammate’s viewpoint | match.js, snapshots.js, assist.js, scene.js, ik.js, fieldLamp.js | observerAssist.test.js, partner.test.js, observer-assist.js |
| Teammate pickups | match.js, snapshots.js, actors.js, ik.js, handoff.js | observerPickup.test.js, pickup-room.js, observer-collect.js |
| Teammate door contact | snapshots.js, actors.js, ik.js, fieldLamp.js | observerDoor.test.js, lever-room.js, observer-door.js |
| First-person door contact | grip.js, handling.js, props.js and match.js | doorContact.test.js, lever-room.js and lever-review.js |
| Doorway visibility and acoustics | acoustics.js, ambience.js, sound.js, observerLight.js and snapshots.js | doorway.test.js, doorway-review.js, doorway-audio.js |
| Moving flashlight handoffs and close highlights | observerLight.js and closeLight.js | beamChoice.test.js, crossing-review.js |
| Multiplayer beam selection and ignition | observerLight.js, snapshots.js, prediction.js, controls.js | beamChoice.test.js, pursuit-review.js, latency.js |
| In-browser Gallery test | src/Benchmark.jsx and src/engine/benchmark.js | benchmark.test.js and benchmark.spec.js |
| Per-joint visibility for light and camera | src/engine/actorBounds.js | renderBounds.test.js, render-cost.js, beam-review.js |
| Optional GPU timing | src/engine/gpuTimer.js and scene.js | gpuTimer.test.js and performance.spec.js |
| Per-area frame cost and active time | scene.js, runtime.js, profile.js and Report.jsx | render-cost.js, performance.spec.js and profile.test.js |
| Route comparison | tests/balance.js | npm run test:balance |
| Camera and flashlight visibility | src/engine/actorBounds.js, occlusion.js | renderBounds.test.js, tools/render-cost.js, tools/wall-review.js |
| Team outcomes and round clock | shared/match.js, partner.js, src/engine/outcome.js | roundStats.test.js and tools/room-review.js |
| Local frame and acknowledgement report | src/Report.jsx, src/engine/profile.js and runtime.js | profile.test.js, performance.spec.js, room-review.js |
| Shuffled role cycles | server/rotation.js and assembly.js | rotation.test.js, ready.test.js |
| Eight-room stress exercise | tests/stress.js | npm run test:stress |
| Cold start and shared countdown | Play.jsx, runtime.js, scene.js, hands.js, useRoom.js, server/assembly.js | startup.spec.js, ready.test.js and latency.js |
| Production compression | server/transfers.js | transfers.test.js and tools/transfer-review.js |
| Floor isolation, routes, rescue protection and contested gates | shared/levels.js, partner.js, match.js, src/objective.js and src/engine/directions.js | survey.test.js, finale.test.js, app.spec.js and tools/layer-profile.js |
| Roof lanes, radio, wet courtyard and twin gates | shared/sky.js, shared/stations.js, shared/match.js, src/engine/sky.js and exterior.js | sky.test.js, pursuit.test.js, route-room.js and app.spec.js |
| Basement passages, emergency lights, lockers and shared lift landings | shared/plant.js, spacing.js and src/engine/plant.js | plant.test.js, spacing.test.js, plant-room.js and app.spec.js |
| Linen passage, live camera, extractor and washer | shared/serviceWing.js, shared/north.js and src/engine/serviceWing.js | north.test.js, service.test.js, service-room.js, reach.test.js and app.spec.js |
| Guest dressers, clues, bed orientation and rescue | shared/guests.js, fixtures.js, cover.js, conceal.js and src/engine/guests.js | guest.test.js, guest-room.js, app.spec.js and guest-film.sh |
| Staff passage, timed shutter and gallery switch | shared/house.js, foyer.js, stations.js, world.js and src/engine/house.js | house.test.js, reach.test.js, foyer-room.js and app.spec.js |
| Security swing direction, grip and clearance | shared/props.js, match.js, src/engine/hotel.js and tools/plan.js | house.test.js and the two open-door review views |
| North wing geometry, collision and acoustic surfaces | shared/north.js, world.js, floor.js and src/engine/north.js | north.test.js, route.test.js, route-room.js and Full and Lite views |
| Zoomable lobby plan and practice locations | src/Plan.jsx, views.js, tools/plan.js | app.spec.js and public/plan.svg |
| Capture, release and injury | shared/partner.js, gestures.js, drills.js, src/engine/grip.js | partner.test.js and both practice drills |
| Wardrobe and bed traversal | shared/cover.js, conceal.js, src/engine/actors.js | cover.test.js and observer frames |
| Body clearance and lift arrivals | shared/spacing.js, movement.js, stations.js | spacing.test.js and extended room walk |
| Delayed observer motion | shared/snapshots.js and prediction.js | delay.test.js, latency.js and the room reconnect journey |
| First-person torso, legs and shoes | src/engine/body.js, footPlacement.js, scene.js, shadow.js | body.test.js, footPlacement.test.js, footPlacement.spec.js |
| Fingertip surfaces and support | tools/pads.js, src/engine/contact.js | pads.test.js, contact.test.js and support.test.js |
| Facial contour and hair | src/engine/features.js, tools/editable.js | features.test.js, realism.test.js and cast portraits |
| Captured gait and derived turns | steering.js, actors.js, tools/export-turns.js | pivot.test.js and transition.test.js |
| Paper trails and swinging service tags | shared/traces.js, scatter.js, noises.js | traces.test.js and smoke.js |
| Remote hand, lamp aim, lean and reach | fieldLamp.js, shared/snapshots.js, server/rooms.js | witness.test.js, smoke.js and app.spec.js |
| Remote beam ownership, stow and charge | shared/battery.js, fieldLamp.js, observerLight.js | field.test.js, observer.test.js and tools/witness.js |
| Standing reach and return catches | ik.js, shared/props.js, hotel.js | reach.test.js and observer captures |
| Telephone, generator, camera, lift and radio | shared/stations.js, panels.js, telephone.js | stations.test.js, smoke.js and practice journey |
| Brass levers and hinged panels | shared/props.js, src/engine/hotel.js | lever.test.js, realism.test.js |
| Guest drawers, wardrobes and kitchen timer | shared/fixtures.js, src/engine/storage.js, noises.js | fixtures.test.js, alarm.test.js, app.spec.js |
| Two-handed inspection and return | src/engine/viewRig.js, grip.js, hands.js | support.test.js, inspection.test.js |
| Footfall materials and pace | shared/floor.js, movement.js, src/engine/ambience.js | floor.test.js |
| Cloth folds, effort and facial tension | src/engine/tailoring.js, face.js, secondary.js | tailoring.test.js |
| Private rooms, roles, reconnect and release | server/rooms.js, src/useRoom.js | rooms.test.js, smoke.js, app.spec.js |
| Capture, rescue, hiding, CCTV, generator and transmission | shared/match.js, interactions.js | game.test.js, hotel.test.js |
| Sprint, turns, stamina, vaults, injury and chase | shared/movement.js, pace.js, stamina.js, vault.js, chase.js | movement.test.js, chase.test.js |
| Cast gallery, rigging, material quality and expressions | src/engine/actors.js, face.js, surfaces.js | realism.test.js, polish.test.js |
| Weather, blackout, ceiling and shoe shadows | lighting.js, exterior.js, shadow.js | polish.test.js and visual review |
| Hotel object library and export | shared/placements.js, src/engine/props.js, tools/export-props.js | assets.test.js and the production build plugin |
| Hotel materials, bedding and recorded security images | src/engine/finishes.js, bed.js, service.js, tools/finishes.py | finishes.test.js, Full and Lite inspection |
| Inspection, record hints and battery label | src/engine/inspection.js, controls.js, inserts.js, runtime.js, Play.jsx | inspection.test.js, grip.test.js, app.spec.js |
| Window projection, surface wear and skin detail | src/engine/moon.js, weathering.js, skin.js | polish.test.js, realism.test.js, Full and Lite captures |
| Full and Lite hand geometry | tools/hands.js, hand-surface.js | grip.test.js and GLB validation |
| First-person contact and item transfer | src/engine/contact.js, grip.js, hands.js, viewRig.js, hotel.js | contact.test.js, grip.test.js and renders |
| Crouch and corner-peek posture | posture.js, shared/lean.js, shared/gait.js, handling.js, actors.js and lighting.js | posture.test.js, posture.spec.js and app.spec.js |
| Flashlight/support wrist exchange | src/engine/inspectionExchange.js, hands.js, contact.js, viewRig.js, pickupPresentation.js | inspectionExchange.test.js, tools/inspection-exchange-review.js |
| Height-aware local reach and lamp clearance | src/engine/interactionClearance.js, grip.js, hands.js, scene.js | interactionClearance.test.js, tools/clearance-review.js |
| First-person pickup timeline and stow | src/engine/pickupPresentation.js, grip.js, hands.js, scene.js | pickupPresentation.test.js, grip.test.js, inspection.test.js, app.spec.js |
| Private body seam and knee correction | src/engine/body.js, bodyClothing.js | bodyClothing.test.js, body.test.js, footPlacement.spec.js |
| Surface-aware footstep and landing audio | src/engine/footAudio.js, footSamples.js, sound.js, ambience.js | footAudio.test.js, footAudio.spec.js, tools/foot-audio-review.js |
| Movement transitions | shared/gait.js, snapshots.js, src/engine/blend.js, viewMotion.js, flashlight.js | transition.test.js, movement.test.js, viewMotion.test.js and viewMotion.spec.js |
| Reception bell | shared/bell.js, match.js, src/engine/hotel.js, sound.js | bell.test.js, smoke.js and app.spec.js |
| Adaptive Lite resolution and local metrics | src/engine/quality.js, scene.js, Play.jsx | budget.test.js, app.spec.js and DEVICE.md |
| Battery, breathing, pulse, score, ambient sound and pursuit | shared/battery.js, shared/pursuit.js, src/engine/ambience.js | immersion.test.js and the browser practice scenarios |
| Rotatable object viewer | src/Objects.jsx | app.spec.js covers all 14 selections, rotation, zoom and exit |
| Anonymous end-of-round debrief | src/roundDebrief.js, RoundDebrief.jsx, useRoom.js, docs/Session.html | roundDebrief.test.js, debrief.spec.js |

Gameplay balance is in SPEC.md. The room-by-room art review is in HOTEL.md. A release is a private playtest build until the remaining physical-device, network and human playtests are recorded.
