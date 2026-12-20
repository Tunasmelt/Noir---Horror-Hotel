# 0.16.14 · Room 102 hiding and searching

The Detective exits the wardrobe and the Silencer searches the bed

## What changed

The old wardrobe could close around the Detective after a successful search. The panels began their closing cycle while the model was still turning. The observer now uses the current cover and search timers, and a successful search holds the panels open through the exit.

Under the bed, the crawl and capture animations both lowered the head. The new animation finishes the crawl before blending into the captured kneel. The Silencer bends to the edge of the bed, keeps the lamp closer and draws the free hand back before the Detective passes. Rechecking Use also prevents two pending entry offers from claiming the same hiding place.

## Recorded comparison

The 26-second silent clip compares identical scripted Room 102 views in Lite at 640 × 360 per side. Each of the two scenes advances through 65 steps of 40 ms. Playback repeats at quarter speed. These are simulation steps, independent of the frame rate of a physical device.

| Measurement | 0.16.13 | 0.16.14 |
| --- | ---: | ---: |
| Minimum head joint height on the Detective’s forced bed exit | −222 mm | 136 mm |
| Middle finger joint distance to the bed search target at confirmation | 732 mm | Under 1 mm |
| Maximum additional delay in the cover and search animations after packet receipt | 85 ms | 0 ms |

The bed search target is a point at the edge of the hiding spot, 480 mm above the floor. The distance is rounded in the recorded timeline. These are skeletal measurements. Hat, sleeve, finger and coat surfaces may still intersect scenery. Network transit time remains.

## Checks

All eight spots were tested for competing entries, interrupted searches, a completed capture, a reserved exit and delayed observer packets. The five investigator rigs were tested at each spot in both quality tiers, with reduced motion paired with the Lite rig for the pose test. The lowest sampled head joint was 102 mm above the floor. The highest while sliding beneath a bed was 141 mm. A separate test kept a stale light bit and visible lamp mesh alive through entry, concealment and exit. Both light pools suppressed its beam and shadow updates.

The clean build passed 270 automated tests. The extended six-seat run covered hiding with a lit torch, capture and rescue. Five- and six-seat pursuit routes completed. Stress checks ran 44 simulated clients in eight rooms. Delay checks reached 240 ms injected round-trip time. Rendering used Chromium software WebGL. No physical phone, human multiplayer session or public internet match was tested.

## Reproduction

Run npm ci, npm run build and npm test. Start npm run dev. Run node tools/observer-cover.js with QUALITY=lite and QUALITY=full in separate FRAMES directories. Set NOIR_URL and CHROMIUM_PATH when needed. For a comparison set BASELINE=1 against the previous server. The reports/cover-v01614 timelines use metres for joints, milliseconds for delay and millimetres for gap. The second sequence starts at image 065. The lamp column refers to the investigator. The gap column refers to the searcher and grows again on release.

Four targeted production browser checks passed. They covered the guest drawer and kitchen timer, wardrobe and station interactions, the Heron and Swift beds, and both basement lockers. See reports/browser-v01614.txt.
