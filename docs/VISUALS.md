# Visual production · 0.16.2

## Reproducible sources

All new room surfaces, models and recorded views were made for this project. Runtime uses the files under public. Preserve CAST-CREDITS.md and motion/LICENSE for the earlier character work.

| Source | Output | Rebuild |
| --- | --- | --- |
| tools/finishes.py | 11 pairs of 768 × 768 local JPEG textures | python tools/finishes.py |
| tools/erosion.py | Packed RGB surface wear in public/finishes/erosion.png | python tools/erosion.py |
| tools/hands.js and tools/hand-surface.js | Six Full and six Lite hand rigs | node tools/hands.js |
| src/engine/bed.js | Channel headboards, curved linen, pleats and stitched bands | npm run props |
| src/engine/props.js | 14 props with vertex wear and hardware | npm run props |
| tools/grip-review.js | Six stills on the Security monitors | node tools/review.js feeds |
| tools/scene-audit.js | Floor layers and world-space extents | node tools/review.js audit |

The optional texture generator uses Python 3, NumPy, SciPy and Pillow. The seed and equations live in the generator. Its output ships with the project. The renderer loads colour maps as sRGB and separate height data for Full. Lite skips height textures, uses a coarser duvet grid and omits some small hardware. The crease patterns are procedural and static. The fountain has fixed water strands. Real-time rain remains separate.

To change a bed, retain the floor origin, metre scale, frame opening and headboard alignment. The Lark and Finch exports carry base colours, cloth shading and UVs. For the textured look use the runtime, which applies the local finish library. The exporter factors the highest cloth multiplier into the base tint to respect normalized colour values. Large fixtures such as the front desk are assembled by the room code.

## Materials and lighting

Full applies the three-channel wear field to nine finishes. Lite applies it to paper, carpet, floorboards and stone. The red channel drives tears and flaking, green drives vertical runs and blue varies surface roughness. Each sample uses the mesh position after the instance transform. A shared projection illuminates one of three window rooms on Full. Its mask is generated locally. Lite uses the existing window point lights.

For the exposed cast, skin.js computes vertex tints in the bind pose using each fitted eye height. It retains the existing colour map and adds a procedural height field, micro-roughness variation and a light-dependent edge tint on Full. This approximates scattering. Hair and facial proportions are inherited from the existing cast.

## Contact checks

The right cuff and hand share a transform relative to the light. Four independent joint chains curve around the handle. The right thumb descends on switch press. On equip the free wrist samples three thumb angles and measures the end pad from the current skeleton. The pickup uses the matching wrist offset. The item moves into the overlay after the simulation awards it to the player. The simulation still owns interruption, the winner of competing claims, stored charge and evidence count.

Run node --test tests/grip.test.js tests/finishes.test.js. The checks cover the four finger pad centres relative to the barrel, switch movement, and a left thumb point on all six hand variants at two aspect ratios. The 1 mm tolerance concerns the estimated pad centre relative to its target. It says nothing about penetration at every vertex. The lower fingers, door lever and remote poses still need visual review.

The inspection tests cover a short use, a hold after award, release, interrupted reach, missing inventory, capture, vault, hiding, sprint, CCTV and round end. The grip tests sample index and middle fingers behind each item during a turn and verify the calibrated thumb position. The initial closure is authored. contact.js adjusts the four support fingers with up to nine passes. Run node --test tests/contact.test.js for the captured pad ranges, index calibration and elbow checks. Extreme camera angles can reveal gaps. The rigid inspection label is a presentation element. It adds no new inventory state.

## Earlier contact study

Start npm run dev on port 3000. In a second terminal at the project root use Playwright Chromium, or set CHROMIUM_PATH to a compatible installed browser. Run these commands sequentially.

    node tools/review.js 53 1325 1516 1444 855 935 1135
    node tools/review.js faces
    node tools/review.js audit
    bash tools/film.sh

The Bash script needs FFmpeg. It renders 250 scripted frames to previews/frames and creates a 12.5 s H.264 clip at 20 fps. Set FRAMES and OUT to change destinations. The clip uses the game renderer with review labels, slowed actions and a separate cue mix. It cuts ahead to the alarm. Play a live round to judge timing. The wardrobe shot demonstrates the search pose with the review hand rig.

The six CRT views are recorded from the scene without hands. Their displays dim with main power. The player-operated CCTV action uses the live gallery camera.

## Presence study in 0.9.5

With the development server running, execute these from the project root. Use Playwright Chromium and FFmpeg as above.

    node tools/presence.js 0 17 51 125 340 226 404
    bash tools/presence-film.sh
    node tools/review.js faces
    npm run export:models
    node tools/check-presence.js

The first command samples poses. Use the full film command for animation continuity. The 185 frames at 20 fps cover first-person walking and crouching, paper flutter, an investigator approaching and turning, and the reception tags. The script places a second actor in the shared scene, sets the review clock and mixes sounds on a separate timeline. It includes slowed sprint footage. This is a scripted render from the game, independent of the live browser and WebSocket tests.

For first-person edits, run node tools/hands.js to rebuild both hand variants. For a single exposure check, compare the first stationary frame to the bright carpet and the soles at mid-stride. Inspect the coat opening under the camera during sprint and while turning. Use node tools/check-presence.js after exporting to check the imported clips and head attachments.

## Handling study in 0.9.6

Read [the clip index](REFERENCES.md) for the original comparisons. With the dev server running, set NOIR_URL to the local development URL with ?quality=full and set CHROMIUM_PATH if needed. Run these from the game root.

    node tools/review.js 049 053 1318 1326 839 855 871 935 1135
    node tools/presence.js 520 620 820 700 714 738
    bash tools/handling-film.sh

The film combines 245 game renders at 20 fps. It shows the gallery stack, a door, the drawer, the guest record, the basement chest, a battery and another investigator. Review cameras set fixed angles and a neutral storm phase. The contact scenes slow some actions and set review exposure. The audio uses a separate timed mix of game sounds. Both scripts use the actual Three.js renderers and omit the live HUD. The second character follows a script. Use live sessions to judge network behavior. Compare the two quality tiers and check item contact at the transition into and out of a hold.

## Shared controls and lights in 0.9.7

With the Vite server running, use Bash. Set CHROMIUM_PATH if the Playwright browser is installed elsewhere.

    NOIR_URL='http://localhost:3000/?quality=full' FRAMES=previews/field-full node tools/witness.js {0..6} {10..37}
    NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=previews/field-lite node tools/witness.js {0..6} {10..37}
    NOIR_URL='http://localhost:3000/?quality=full' bash tools/service-film.sh

The first two commands check 35 images each. Frames 0–6 toggle lamps, 10–19 test occlusion and stowed or empty lights, and 20–37 place an observer beside an interaction. One light still has a powered lens behind the closed door. The wall blocks it from view and the scene assigns it no beam. The gap in the log uses a joint as a contact proxy. Wrist distance is a different measurement.

The film combines 96 observer frames with 238 service frames at 20 fps. It uses game geometry, scripted camera positions and a separate mix of synthesized game cues. Timing is adjusted for review. It omits the interactive HUD. Frame numbers 900–951 exercise simultaneous torches. The other observer sequences show the guest drawer and entry into CCTV. The paired stills use the same elapsed action time for 0.9.6 on the left and 0.9.7 on the right. Earlier immediate camera or lift transfers can produce different viewpoints at that time.

## Encounter capture in 0.9.8

Start npm run dev in one terminal. Set CHROMIUM_PATH if using a custom Chromium executable. In a second terminal run the following commands.

    FRAMES=/tmp/noir-encounters OUT=/tmp/NOIR-Encounter-v0.9.8.mp4 bash tools/encounter-film.sh
    REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=/tmp/noir-lite node tools/encounter.js 12 114 213 315 411 417 425 444 513 521 528 544 615 622 720 825

The film requires FFmpeg. Its 270 game-rendered frames run at 20 fps with a separate audio mix. The camera shows capture and rescue twice, then the wardrobe, bed and gallery pass. The hundred digit selects the view. Use 7 for the first-person wardrobe view or 8 for the first-person bed view. The frame index advances simulation at 24 to 26 steps per second, slowing the action slightly for inspection. This is a scripted review. Use the room tests for synchronization and DEVICE.md for hardware checks.

## North wing review in 0.10.0

Run npm run plan and npm run props from the project root. With npm run dev running, use the following in a second terminal. A custom Chromium executable can be supplied through CHROMIUM_PATH.

    node tools/review.js audit
    FRAMES=/tmp/noir-full node tools/wing.js 0 100 200 300 400 500 600 700 800 900 1000 1100
    REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=/tmp/noir-lite node tools/wing.js 0 100 200 300 400 500 600 700 800 900 1000 1100
    FRAMES=/tmp/noir-film OUT=/tmp/NOIR-NorthWing-v0.10.0.mp4 bash tools/wing-film.sh

The FFmpeg recipe produces seven 30-frame takes at 20 fps. These are scripted views at eye height with a separate mix of in-game cues. The cuts between rooms skip walking time. For traversal time use node tests/route-room.js.

## Reception review in 0.11.0

Run npm run dev in another terminal. Set CHROMIUM_PATH to a Chromium executable if required. Keep Full and Lite captures in separate folders.

    node tools/review.js audit
    FRAMES=/tmp/house-full node tools/house.js 15 115 312 425 513 600 625 812 1100 1216 1320 1335 1348 1400 1500
    REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=/tmp/house-lite node tools/house.js 15 115 312 425 513 600 700 1216
    FRAMES=/tmp/house-film OUT=/tmp/NOIR-Reception-v0.11.0.mp4 bash tools/house-film.sh

The preview combines 244 frames at 20 fps. The cameras, lighting transition and character routes are scripted. The movement and interactions use the game modules. The shutter cutaway varies the slat height directly. The separate cue mix is produced by tools/house-audio.js. For actual chase timings, use node tests/foyer-room.js.

## Guest review

With the development server running, use a separate browser for these scripted in-engine views. Set CHROMIUM_PATH if needed. The film uses FFmpeg and a separate mix of material cues. It shows first-person searches and the slide under the green bed. Network tests are recorded separately.

    FRAMES=/tmp/full node tools/guest.js 8 108 208 308 414 517 613 629 812 912 1012 1112
    FRAMES=/tmp/lite REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' node tools/guest.js 8 108 208 308 414 516 613 629 812 912 1012 1112
    FRAMES=/tmp/film OUT=/tmp/NOIR-GuestWing-v0.12.0.mp4 bash tools/guest-film.sh

## Service wing review

Start the development server. Set CHROMIUM_PATH to the browser executable if needed.

    FRAMES=/tmp/full node tools/service.js 9 110 1029 210 310 409 515 610 711 817
    FRAMES=/tmp/lite REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' node tools/service.js 9 110 1029 210 310 409 515 610 711 817
    FRAMES=/tmp/film OUT=/tmp/NOIR-ServiceWing-v0.13.0.mp4 bash tools/service-film.sh

The 212-frame film uses scripted inputs, a staged runner, a staged blackout and a separate audio mix. Real socket tests are logged separately.

## Basement review

Start the development server in another terminal. The script uses Chromium and FFmpeg. The clip has 174 frames at 20 fps. It stages a blackout and a generator restart in separate shots with a custom sound mix.

    FRAMES=/tmp/full node tools/plant.js 9 118 210 310 410 510 609 625 709 810 910 1010 1110
    FRAMES=/tmp/lite REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' node tools/plant.js 9 118 210 310 410 510 609 625 709 810 910 1010 1110
    FRAMES=/tmp/film OUT=/tmp/NOIR-Basement-v0.14.0.mp4 bash tools/plant-film.sh

## Rooftop and exterior

Run the development server first. Capture tools use Chromium. The film also needs FFmpeg. Shots use staged positions and a separate sound mix.

    FRAMES=/tmp/full node tools/sky.js 9 210 318 410 510 1010 600 626 1210 1310
    REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=/tmp/lite node tools/sky.js 9 210 318 410 510 1010 600 626 1210 1310
    FRAMES=/tmp/film OUT=/tmp/NOIR-Rooftop-v0.15.0.mp4 bash tools/sky-film.sh

## 0.16.0 hotel walkthrough

Run the development server. The tour covers all 17 named areas followed by two character views. The separate passage shots look through the same opening from opposite sides. The MP4 includes a staged sound mix and 190 frames at 10 fps.

    FRAMES=/tmp/tour node tools/tour.js $(seq 8 100 2008)
    REDUCED=1 NOIR_URL='http://localhost:3000/?quality=lite' FRAMES=/tmp/lite node tools/tour.js $(seq 8 100 2008)
    FRAMES=/tmp/film OUT=/tmp/NOIR-Hotel-v0.16.0.mp4 bash tools/tour-film.sh
    node tools/layer-profile.js

## Startup captures

Run npm start in a second terminal. Set NOIR_URL for a different server and CHROMIUM_PATH for a local Chromium. The solo review holds the hand response until the first screenshot. The room review uses a browser host and five WebSocket peers. It releases the sixth acknowledgement only after the host shows five ready players.

    FRAMES=/tmp/arrival node tools/start-review.js
    FRAMES=/tmp/arrival node tools/room-review.js
    node tools/transfer-review.js

## Performance report

The production browser test visits Reception, the kitchen passage, basement, north catwalk and courtyard. It rotates from portrait to landscape before opening the report. The room review also saves a six-seat report. Set CHROMIUM_PATH as needed.

    PROFILE_FRAMES=/tmp/phone npx playwright test tests/performance.spec.js
    FRAMES=/tmp/group node tools/room-review.js
