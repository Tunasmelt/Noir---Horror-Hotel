# NOIR 0.16.8 · Gallery pursuit

Approach and close-range detail

## What the player sees

In the previous Lite build the projected beam jumped to the side wall for eight frames, or 320 ms of scripted time, while the first teammate still illuminated the approaching Silencer. The beam then jumped back. The new selection checks where each beam passes closest to the viewing line between 1.25 and 6 metres. Nearly parallel beams keep the six-metre check. The renderer still checks the lamp origin and both lines of sight. Selection never depends on the position of an enemy.

Lite keeps a single projection. The handoff at frame 49 remains visible. The second light switches off at frame 74 and returns at frame 80. The renderer can immediately drop a stowed or unpowered torch. Full can still project both. Neither mode adds light where nobody is aiming. A face above a low beam can stay dark.

## Close-range detail

At touching distance a bright patch erased folds and buttons on the coat. The in-game actor shader now limits flashlight illumination to its strength at 2.2 metres. Hotel lights, the first-person hands, light direction and the existing shadow tests stay unchanged. The filter relies on the current spotlight ranges and the Three.js lighting chunk. Keep the shader regression test when upgrading. There were no changes to movement, captures, battery drain, audio or global exposure.

## Matched Lite replay

Four scripted actors at 640 × 360, with normal motion, a stationary observer and two moving lamps. A 3.6 second sequence contains 90 poses at 40 ms intervals. The video also repeats the handoff at half speed. Playback timing is independent of rendering speed. The review poses bypass match outcomes to allow an uninterrupted close pass.

| Gallery blackout | 0.16.7 | 0.16.8 |
| --- | ---: | ---: |
| Beam owner changes | 5 | 3 |
| First handoff frame, starting at 0 | 37 | 49 |
| Draw calls over 90 frames | 53,745 | 53,817 |
| Triangle submissions over 90 frames | 19,116,706 | 19,242,070 |
| Bright pixels in the frame 63 detail | 300 | 0 |

The first 25 frames in the original before and after runs matched pixel for pixel. The highlight count uses grayscale values of 235 or above in the source rectangle from (255, 170) to (430, 305), excluding the right and bottom edges. The intermediate build with only beam selection changed still had 300 such pixels. The final replay submitted 0.66% more triangles. It does not establish GPU cost or an FPS improvement.

The clean Lite rerun reproduced every owner, draw count and triangle count. Of 20,736,000 pixel comparisons, 14 differed across 13 frames. The largest channel difference was 30 on a 0–255 scale. No frame differed by more than two pixels. The cause of the isolated differences was not established.

## How to reproduce

Run npm run dev. Use node tools/crossing-review.js with QUALITY=lite and QUALITY=full, each with a separate FRAMES directory. Use CHROMIUM_PATH and NOIR_URL as needed. The tool emits JSON and 90 source PNGs. Point the same tool at the previous server to regenerate the baseline. The old revision fails the new owner assertion after saving its frames. Use tools/pursuit-review.js for reduced motion and fixed poses.

## Multiplayer and limits

A clean installation passed 248 unit tests. Across eight loopback rooms 44 scripted clients exercised isolation and reconnection. Six clients agreed on torch state in 37, 135, 220 and 293 ms with respective injected round trips of 0, 80, 160 and 240 ms. These are single simulated network runs. Separate five- and six-seat routes each reached a courtyard capture and three escapes. The inventory check verified 37 placements and 14 props.

Chromium used software rendering. No human recognition times, physical mobile or desktop GPU timings, internet playtests or competitive balance conclusions are available. The next scene to check is a moving doorway crossing where wall occlusion, audio and teammates change together.

Five targeted production browser journeys passed, covering blackout and evidence pickup, capture and vault practice, the emulated phone report and delayed hand loading in Lite and Full. The Full replay retained both eligible lights and released each switched-off source on the correct frame. Both quality settings passed all six reduced-motion poses. In reports/crossing-v0168, folders b, m and a hold original baseline, selection-only and final frames respectively.
