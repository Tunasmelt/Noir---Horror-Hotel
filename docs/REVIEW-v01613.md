# 0.16.13 · Watching a capture and rescue

Shoulder approach in two interactions

## What changed

At the Kitchen corridor the Silencer’s hands used to hang near the Detective’s waist and jump upward when capture took effect. The Journalist could be reaching into empty space while the Detective was already starting to stand. The observer now follows the received action timer. The hands aim at separate points that move with the Detective’s shoulders. A deeper step brings the rescuer down to the crouched player.

A hidden flashlight had retained its previous lens intensity. The lens now goes dark as the model stows. A stale Use offer is checked again when it executes so two rescuers cannot both start from the same offer. If the first attempt breaks off, another player can step in.

## Replay measurements

The 12-second silent clip shows matching views at 25 simulation steps per second and repeats at quarter speed. Each side is a scripted Lite render at 640 × 360. Capture and rescue start from separate controlled states with player origins 1.12 m apart. The render rate on a physical device remains unmeasured.

| Sample | 0.16.12 | 0.16.13 |
| --- | ---: | ---: |
| Largest additional gesture delay after receiving the packet | 85 ms | 0 ms |
| Greater of the two middle finger joint to corresponding upper arm joint distances at 240 ms into capture | 589 mm | 138 mm |
| Same measurement at 280 ms into rescue | 687 mm | 149 mm |
| Minimum distance between hip joints in the two sequences | 677 mm | 533 mm |

Those distances measure the approach, with the bones inside the models. The actual grip targets are offset toward the helper. The old lamp was invisible when stowed, even though its material still retained a brightness value. In Lite and Full all 44 active samples per tier showed a hidden lamp and zero lens emission. Removing the extra animation delay does not eliminate network transit time.

## Coverage and limitations

The rig test covers 180 combinations of action, investigator pairing, quality, spacing and orientation. It uses five investigator roles and the Silencer, with starting distances of 0.75, 1.12 and 1.35 m and three partner headings. At contact through 480 ms, the middle finger joints had to stay within 15 mm of their grip targets. Hip joints had to remain over 500 mm apart throughout. This checks skeletons and approximate contact points. Fingers, sleeves, knees and coats can still intersect, particularly at unusual approach angles or the limit of interaction range. These changes affect remote characters and leave first-person controls and the server’s capture and rescue timing intact.

The clean build passed 266 automated tests. The extended six-seat session covered capture, rescue and relighting. Five- and six-seat pursuit routes completed. Eight rooms with 44 scripted clients passed the stress checks. Tests with up to 240 ms injected round-trip delay covered capture and stow. The matching replay frames use a local packet sequence. No human group, public internet session or physical phone was tested.

## Reproduction

Run npm ci, npm run build and npm test. Run npm run dev and then node tools/observer-assist.js with QUALITY=lite or QUALITY=full, setting FRAMES to separate folders. Set CHROMIUM_PATH and NOIR_URL when needed. For comparison set BASELINE=1 with the old server. Under reports/assist-v01613 each timeline uses metres for joint coordinates, milliseconds for lag and a zero-based frame index for each sequence. The second sequence starts at image 030.

Four targeted production browser checks passed in Chromium with software WebGL. They covered a private room with guest disconnect and rejoin, chase and vault practice, isolated capture and rescue with retry, and reduced-motion portrait battery inspection. See reports/browser-v01613.txt for the selected tests.
