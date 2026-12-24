# Project guide

| Directory | Responsibility | Entry point |
| --- | --- | --- |
| src | React lobby, session, HUD, practice and gallery | main.jsx, useRoom.js, Play.jsx, Gallery.jsx |
| src/engine | WebGL lifecycle and player presentation | runtime.js → scene.js → hotel.js, actors.js, hands.js |
| shared | Serializable rules, movement, actions, collision, chase and prediction | match.js, movement.js, world.js, chase.js |
| server | Static production server, optional HTTPS access gate, Vite in development and private rooms | index.js, rooms.js, access.js |
| public | Cast variants, local texture pairs and six security stills | models, lite, hands, hands-lite, finishes, feeds |
| assets | Placement records, prop and bed exports | props, furniture, catalogue.json, scene-inventory.json |
| motion | Input motion and redistribution notice | LICENSE |
| tools | Model construction, retargeting, exports and staged renders | build.js, editable.js, export-props.js |
| tests | Node unit tests, browser journeys and six socket peers | app.spec.js, smoke.js |
| docs, reports, previews | Intent, design, limitations, recorded checks and review images | SPEC.md, REVIEW.md |
| plugins, mcps | Build plugin and optional local context tools | README.md in each |
| .agents/skills | Project workflows for rooms, grip, device checks and release | SKILL.md in each workflow |
| dist | Generated browser client and mirrored public data | index.html |

## Multiplayer AI

The host lobby setting enters rooms.js via the strict packet decoder. At round start the authoritative server assigns stable negative internal actor IDs to missing seats; shared/bots.js builds private controller memory, while match.js and movement.js still own all outcomes. Humans alone have transport ownership and readiness. Mixed results are labeled separately.

## Round debrief

useRoom.js creates a completed-round report from an ended authoritative snapshot only for an original seat. roundDebrief.js reuses engine/outcome.js to select anonymous totals. RoundDebrief.jsx displays them and offers a local download. The independent performance recording and the authoritative server rules are unchanged. docs/Session.html validates compatible v0.16.32–0.16.38 round reports before prefilling its manual form.

## Local inspection

A key or pointer press in controls.js supplies a single use intent and a local held flag. The first goes through normal simulation. After the pickup is confirmed, inspection.js reads the current award and drives a copy of the gesture for the local view. runtime.js keeps authoritative state for the HUD, sound and network. In scene.js, only the hand render and the local object lookup receive the extended gesture. grip.js composes the turn with the object-space wrist pose. inserts.js creates the hidden memo or strip once per world pickup. The held clone shares its resources.

## One interaction

The browser collects key or touch intent. Online, useRoom receives snapshots and controls sends inputs every 40 ms through runtime. The server simulates movement, resolves actions and ticks gestures. The HUD reads authoritative inventory. Prediction replays pending movement on a copy. Remote poses interpolate with an 85 ms buffer. The two render passes share the interaction target and timing. Solo runs the same rules locally, with a separate state for the timed chase.

Start at the symptom. A missing prompt belongs in match.js or interactions.js. A wrong target belongs in placement data. A floating hand belongs in grip.js or the rig. A missing room in production calls for a fresh build and a check of the server route.

## Contact and timing

The wrist and elbow targets live in the view camera. contact.js adapts the support fingers in the item's coordinate system. Each frame starts from the role's base pose. The interpolation clock in shared/snapshots.js supplies both boost and stride to the remote mixer. Local hand braking comes from shared/gait.js and never moves the player.

shared/bell.js checks reach and builds a sound mix. shared/match.js records the strike sequence. The client consumes that sequence once for audio and uses the remaining timer to animate the plunger and display the caption. Only the render loop reads the local frame budget in quality.js.

## Fixtures, sound and body animation

- shared/props.js computes panel pose, moving contact points and lever travel. shared/fixtures.js owns reach checks, drawer and pantry timers and one alarm sequence per wind. shared/match.js advances them online and in practice.
- src/engine/storage.js builds the fitted panels, handles, memo and timer for rooms.js and service.js. The fittings stay attached to the room. Their motion reads shared state.
- shared/floor.js maps each shoe position to a material. footAudio.js reads the displayed local/observer stride clock and interpolates the material position at the integer crossing, then consumes it once with a per-player high-water mark. It uses the current body position for the existing aperture, range and level gates. footSamples.js creates the original short heel/toe and landing clips, sound.js owns and disposes the WebAudio graph, and ambience.js scales breathing by boost and stamina debt. noises.js continues to own the shared fixture cues. runtime.js resets the stride cursor at practice jumps and session discontinuities and publishes captions separately.
- src/engine/viewRig.js fits the two-hand inspection, while tailoring.js and face.js handle body and face motion on third-person characters. The editable exports carry the deformation shapes.

## Player presence

body.js builds a private cropped copy of the actor. The server never receives that geometry. footPlacement.js samples the actual skinned sole, models the top of major floor layers, anchors a contact landmark during stance and uses the existing leg IK with bounded correction. On body re-entry, positionBody resets the private mixer, steering and bind transforms before applying the current pose. Local shoe shadows use measured lift. None of this affects shared collision, movement, audio events or observed rigs. steering.js derives pivot steps from Walk. tools/export-turns.js bakes the two explicit quarter turns. features.js fits the faces and hair before the animation controls are built. tools/pads.js sculpts the close-up hands during node tools/hands.js.

World interactions use shared/traces.js for authoritative events and analytic poses. scatter.js draws them and noises.js consumes each new event once. fieldLamp.js positions the observer's copy of the torch after the remote actor pose. The local HUD and item inspection keep reading the immediate player state.

## Hand fit and light in 0.9.6

- src/engine/viewMotion.js samples actual movement heading and local view turns, filters world-space travel before projecting into view space, and leaves simulation and aim unchanged. flashlight.js shares its wrapped-angle and view-discontinuity utilities.
- src/engine/posture.js handles guarded peek easing, crouch arm offsets, spine pivot and spotlight origin sweep. The shared lean sweep clips against the existing world without shifting the player capsule.
- src/engine/handling.js samples wall clearance and defines the approach and release curves. pressure.js sets the lamp mount and supplies the contact shader and its CPU reference. grip.js computes targets for the two views.
- src/engine/handoff.js moves the awarded world mesh after the other actor has solved its hand pose. hotel.js restores it from the catalogue before each frame. fieldLamp.js solves the other hand, then observerLight.js assigns the eligible shadow maps according to the graphics tier.
- lighting.js manages practice weather and close-range exposure. motes.js draws a single transparent particle batch in Full. Reference notes and clip links are in docs/REFERENCES.md.
- tests/pressure.test.js, tests/handling.test.js, tests/observer.test.js and tests/assets.test.js cover the new checks. tools/handling-film.sh assembles both scripted camera studies.

## Observer and service checks in 0.9.7

- shared/stations.js owns control positions, permissions, timing and transitions. shared/props.js supplies moving contact points and the door return. shared/battery.js defines when the torch is available.
- src/engine/telephone.js, panels.js and storage.js draw the receiver, buttons, generator and wardrobes. ik.js solves the step, spine, free hand and support arm. fieldLamp.js checks the other shoulder and places the torch. noises.js emits each shared service cue once per event.
- tests/stations.test.js, reach.test.js and field.test.js exercise action timing, contact and light ownership. tools/witness-scene.js supplies repeatable observer samples. The optional renderer callback is used only by the review harness. tests/smoke.js runs six sockets through the real server.

## Encounter flow

The room server and solo practice use shared/match.js. The simulation checks partner eligibility in shared/partner.js, hiding paths in shared/cover.js and floor clearance in shared/spacing.js. The two practice states come from shared/drills.js. The renderer reads shared/snapshots.js for remote presentation, src/engine/grip.js for local hands and src/engine/actors.js for the visible skeleton. Person-to-person reaches follow the target as it moves. The GLBs remain unchanged.

Run npm run test:latency for the delayed six-socket checks. For a reproducible camera sequence use tools/encounter-scene.js with the commands in VISUALS.md. ROADMAP.md lists proposed later map work.

## North wing and navigation

The authoritative geometry in shared/north.js supplies the wall cuts, pillars, bed rectangles, piano, machines and rug bounds. shared/world.js includes it in the hotel. shared/floor.js assigns the step material. The shell in src/engine/lobby.js renders the walls. src/engine/north.js builds the thresholds and fixed furnishings. The floor plan is generated by tools/plan.js, served from public/plan.svg and displayed in src/Plan.jsx. Run npm run plan before building after a layout change. The room test uses tests/itinerary.js for both fixed-step and real socket runs.

## Reception and gallery

shared/foyer.js defines the footprints, opening and switch positions. shared/house.js handles interaction checks, timers and power loss. shared/stations.js advances the hand contact. shared/world.js handles collision and sight, and shared/props.js defines the Security hinge. The same hinge selects the latch end for the rendered door, hand targets and tools/plan.js.

src/engine/house.js builds the fixtures and animates the slats, buttons and lamps. hotel.js and rooms.js place them. lighting.js, shadow.js and noises.js handle the environment. src/views.js lists the practice starts. src/Play.jsx shows the nearby shutter state.

## Guest rooms

shared/guests.js holds room identities, drawer centres and clues. shared/world.js supplies the north bed exits and solid dressers. shared/fixtures.js and shared/props.js own the tray state and grip. shared/cover.js and shared/conceal.js orient the two viewpoints. src/engine/guests.js builds the personal objects, lighting and new cabinets. src/engine/storage.js animates all four trays. Source for review shots lives in tools/guest-scene.js.

## Service wing

shared/north.js defines both passage openings. shared/world.js and shared/floor.js name the zone and select footfalls. shared/serviceWing.js owns the equipment targets and timers. shared/stations.js validates contact and the generator transition. src/engine/serviceWing.js builds the equipment, pipes and lights. scene.js selects the camera. noises.js spatializes the motor samples from sound.js. runtime.js and Play.jsx provide the captions. tools/service-scene.js records the review shots.

## Basement

shared/plant.js holds wall runs, door centres, locker positions and furniture footprints. shared/world.js registers collision and room names. shared/spacing.js and shared/stations.js handle arrival positions. src/engine/plant.js builds the basement extension and advances locker panels. src/engine/lighting.js preserves emergency lamp output. tools/plant-scene.js supplies review views. tests/plant-room.js runs the group route through a local WebSocket server.

## Rooftop and courtyard

shared/sky.js defines exterior collision footprints and opening progress. shared/world.js adds the perimeter. shared/stations.js starts the grilles at radio contact. shared/match.js advances their common clock. src/engine/sky.js builds the mechanical and architectural details. src/engine/hotel.js updates the visible layer. Practice starts live in src/views.js with isolated state in src/engine/runtime.js.

## Hotel review

tools/survey.js samples walkable positions on each floor from one starting point. tests/survey.test.js checks rendered clearances using assets/scene-inventory.json. src/objective.js builds directions from public match state. shared/levels.js defines which floor can show an actor or emit sound. tools/tour-scene.js stages player-height views. tools/layer-probe.js instruments visibility assignments in Lite mode.

## Startup

src/engine/scene.js prepares local hands and the occupied remote cast. src/engine/runtime.js draws a hidden frame, acknowledges the round and waits to start input. src/Play.jsx displays the current phase. server/assembly.js owns the ready set and countdown. server/transfers.js shares compressed responses by built filename for the life of the process. tools/start-review.js and tools/room-review.js capture production startup from a browser.

## Performance reports

The profiler is optional. src/engine/runtime.js samples visible animation frames, src/useRoom.js reports socket acknowledgements, src/engine/profile.js holds fixed millisecond histograms and at most 100 outstanding inputs. src/main.jsx keeps the latest report in React state. src/Report.jsx exports a local JSON blob. The exported values omit URLs, room codes, seat identifiers and resume tokens. server/rotation.js separates gameplay slots from socket order. tests/stress.js starts a separate server process and drives local clients.

## Private body clothing

bodyClothing.js clips only the local cloned body at the view height and arm-weight boundaries. It interpolates UVs, existing morphs and normalized joint influences. Covered skin above the ankle is omitted; local knee morphs follow the final thigh/shin bend after foot placement. Remote cast, hands, shared movement and audio are not changed.

## Private pickup presentation

pickupPresentation.js schedules the local reach and carry independently of snapshot progress after the authoritative award. scene.js passes only the derived visual player to the hand/world presentation; the shared state and owner remain unchanged. A camera-relative contact anchor prevents the held item from tracking the shelf after transfer. The visual timeline retires on interruption and stops below the viewport before finger release.


## Interaction clearance

interactionClearance.js builds a nearby, height-aware set of visual proxies from the hotel wall list, authored worktop dimensions, current door transforms and shutter slats. The rendered world eye checks the target before setContact projects it; a blocked award cannot revive an invalid anchor. For near-view carried items the image ray and scale change together before the wrist/pad solve. Free and lamp wrists use a separate conservative proxy fold; the beam mount remains inside the clear segment. Shared ownership, movement, remote actors and planted or paired poses are unchanged. The proxy is not a per-triangle hand collision system.


## Inspection exchange

inspectionExchange.js owns a private two-stage exchange between the flashlight and the mirrored right support wrist. Both sides are below the frustum at the midpoint. The full support transform uses the current item and left grip while inspecting; on release it is retained in camera space and gradually lowered independently of the left hand. contact.js captures mirrored finger targets and interpolates from relaxed authored rotations. The flashlight prop, sleeve and pressure shader follow the chosen mode. Reduced motion switches directly; paired/plant/cover contacts and hard camera cuts reset the exchange. A short pending hold can pause the private carry before inspection confirmation; only a confirmed item remains visible, and the shared battery, light, action and inventory state remain untouched.

Local bot mode uses shared/bots.js and botNav.js with the normal 25 Hz movement, contact and match resolver. The runtime renders the same cast and HUD, without a socket. server/admin.js mounts the isolated password gate before player access and static serving; adminPage.js contains the server-rendered dashboard, and rooms.js exposes bounded operator methods.
