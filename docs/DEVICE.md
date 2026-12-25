# Phone playtest · 0.16.2

## Start a local test

Install Node 22.12 or newer on the host. From the extracted NOIR-React directory run `npm ci` and `npm start`. On a phone connected to the same trusted network, open `http://HOST:3000/?quality=fast&stats=1` using the host's LAN address. Select Solo practice. To join a match, enter the private code in the lobby. The stats flag belongs before a room hash. No telemetry is uploaded.

## Read the display

The optional line under Stamina shows the recent frame rate, the 90th percentile of the time between rendered frames in milliseconds and the drawing buffer dimensions in pixels. It includes delays in browser scheduling. It measures neither server ping nor touch latency. A 33 ms frame interval is approximately 30 fps.

New players start in Fast with a 60 FPS ceiling and a drawing buffer up to 400 pixels on the long edge. At 45–60 FPS, frames take about 16.7–22.2 ms. Lite starts at up to 1,000 pixels along the long edge. Adaptive Full caps that edge at 1,920 pixels. Adaptive Lite and Full reduce distant character detail beyond four and five metres respectively at full render scale. The near mesh returns one metre closer. At reduced resolution these distances scale down to as little as 60% of the original distances. Interactions, vaults and cover poses retain the original meshes. Adaptive shadows use simpler character silhouettes. Turn off adaptive resolution to retain the highest available character detail in the selected tier.

Each sampling window needs at least 1.5 seconds and four frames. The controller drops the longest interval before averaging, while the displayed statistics include all samples. Two slow windows lower the scale through 100%, 90%, 80%, 72%, 60% and 45%. Severe load can skip directly to 60%. Three consecutive frames longer than 1.5 seconds trigger 45%. Four fast windows restore one step. Changing the cap, rotating or switching tabs clears the sampling window. HUD text, collision geometry and server timing retain their original scale.

After `npm run build`, run `node tools/frame-check.mjs auto lite` with Playwright Chromium installed or set `CHROMIUM_PATH` to its executable. The probe uses port 3526 on loopback. Compare the same browser and viewport on an idle machine. It measures 34 rendered frame intervals after six warm-up frames. Set `MOVING=1` for 12 seconds of walking, turning, flashlight use and crouching. Add `ROOM=1` to create a private room on the local server with five bot seats. Run `node tools/bot-cost.mjs` separately for one cold and three warm five-bot rounds.


## Repeatable route

1. Record phone, browser, power mode, screen orientation, graphics tier and whether reduced motion is enabled. Allow assets to load. Let the first sample window pass.
2. Walk and sprint down the gallery. Turn quickly at reception. Record frame timing, legibility and whether the flashlight settles after stopping.
3. Use Desk bell with sound enabled and muted. Confirm one press, a visible caption and a four-second lockout. Check the phone to the right. In a room ask a second player to listen in the gallery and behind a closed door.
4. In Battery practice hold Use and turn the pack with a second finger. Release and check for one award. Rotate the phone. Repeat with a record and read the memo. Look for a gap at contact or fingers showing through the front.
5. Finish a full 15-minute match with five or six participants. Compare the same camera position at minutes one and fifteen. Note heat, battery use, stutters and the slowest section. Repeat on Full if practical.

| Device and tier | Location | Minute | FPS | p90 ms | Buffer | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Pending hardware run | Reception | 1 | — | — | — | — |
| Pending hardware run | Reception | 15 | — | — | — | — |

Browser emulation checks input layout and orientation. Physical performance and six-human balance remain unmeasured.

## Additional route in 0.9.4

Repeat in portrait and landscape. Select Guest drawer, tap Use and read the memo. Switch to Kitchen cupboard. Open it, wait for Wind timer and tap Use again. Move away with audio muted and check the caption after four seconds. With each hand style, hold a battery, drag with the other finger and release. Inspect thumb placement and the returning flashlight. Record device model, screen orientation and frame times.

## Presence route

Select Body practice in Lite and record the delay before the shoes appear. Walk, crouch, change character twice and look up again. Repeat with reduced motion. Sprint over the first pile and check for flicker when paper settles. In a second room compare a partner's slow turn and flashlight toggle with the view on their device. Record any difference in timing, heat or sustained frame rate after ten minutes.

## Handling checks

On a portrait screen start Battery practice, hold Use, rotate the pack and release. Repeat with a quick tap and interruption. Check the wall tuck while approaching the closed door. Lite renders the local torch and one remote shadowed beam. Other visible lenses remain lit. Dust is disabled. Compare with Full on the same device and repeat with reduced motion. Desktop touch emulation does not establish mobile frame time or heat.

## Six-player stress route

With all six seats filled, have five players aim at different points on the carpet. Record the frame interval while all five lamps are on, then again with lamps off. Repeat with the lifts and doors between players. Compare low-charge behavior, alternating lamp toggles, camera entry, return from hiding and a rescue. Log missed presses or hot devices. Use the same camera angle, thermal conditions and lighting for comparisons.

## Partner checks

Record both devices during a capture attempt and a rescue. Include one turn away before contact. Watch for a flash of a stowed light, a dropped input or a second collapse after release. Repeat with reduced motion enabled. Approach a teammate at the wardrobe, leave while the aisle is occupied and try a crowded lift. Note the device, graphics mode, network type and any apparent movement correction. The local latency runner covers ordered delay and jitter only.

## North wing

In portrait, open Floor plan and zoom in. Check the two lift destinations and the locked ends, then fit the sheet and return. Switch to Lite and use the five new practice locations. Trace the longer route at normal power and in a blackout. Record sustained frame intervals looking down the connected suite doors, then turn toward a wall and compare. Repeat on the same device in Full.

## Reception checks

On a phone, move to Staff passage in practice and tap Use. Read the shutter countdown while moving into the Gallery, then approach from Security. Try to rearm before reset. Rotate the device during Gallery lights and check the restore prompt. Repeat with Lite and reduced motion. Log device, browser, frame interval, heat and any missed tap. A desktop touch emulator covers layout only.

For the guest wing, try Heron and Swift drawer and bed starts on a phone. Check that the Use button stays reachable, the memo fits, and a sideways drag reveals the doorway at floor height. Repeat in Lite with reduced motion.

In the service wing inspect the 14 m sound captions with audio muted. Check that the drawer, CCTV and washer prompts fit in portrait. Walk through the linen passage with reduced motion. Verify that the switches change colour and the fan stays still.

On a phone, switch the torch off at Emergency route, check both entrance signs and use each locker. Confirm that a thumb can operate the return lift after a crowded arrival. Log any frame drops near the gauge and emergency lights.

Check silhouettes against both gate openings in rain. Test touch extraction with rescue nearby. Check frame intervals through the roof and yard with five remote torches and repeat with reduced motion.

Verify Kitchen passage and Security passage on foot. Repeat with the torch off and with touch input. Record how often a rescuer accidentally escapes and how long the rescued player stays free. Test both client roles with an actual network delay.

## Cold start and readiness

Clear browser site data before joining a fresh test room. Compare the first visible frame against a warm reload with the same role. Record startup duration, missing wrists or a missing beam, 90th percentile frame interval, heat and battery use at 0, 5 and 15 minutes. Repeat once on mobile data with a reachable test server. During a six-person round, have the last device join on a slower connection. Confirm the timer remains at 15 minutes until the countdown finishes. Try leaving during preparation. Record capture and rescue counts by spawn and role before deciding on balance changes.

## Record a field test

Select Record local performance before entering practice or a match. Leave the game and choose View performance report. Save JSON before reloading or replacing the report. The older stats URL flag only displays live measurements.

- First render measures the preparation interval after scene setup, excluding initial page download and countdown.
- Area FPS uses total sampled intervals divided by their elapsed seconds. The first interval after crossing a doorway counts in the new area. The 90th percentile uses rounded milliseconds with values over 5000 grouped at 5001. Maximum duration remains available. Frames strictly over 50 ms are counted separately.
- The export groups active time into minutes 0–5, 5–10 and 10 onward. Hidden-tab and disconnected intervals are excluded. A long frame while active still counts.
- Input acknowledgement measures the time between sending an input and handling the server snapshot acknowledging that exact sequence. It includes client scheduling, server tick and network time. Superseded inputs with no matching acknowledgement are excluded. It is not a raw ping.
- Heat and battery consumption require external measurements. Compare like-for-like areas and roles. The report does not contain device identifiers or room credentials.

## Private match results

For each group size, play a full rotation with a consistent roster. Use a single exported report per match for team outcomes and separate reports per device for frame times. Label practice and interrupted sessions separately. The round section includes the result, elapsed game seconds, records, transmission, investigator count, captures, rescues and escapes. Captures and rescues count transitions, so a single person may contribute more than once. Escapes count distinct investigators. Incomplete and interrupted sessions do not establish a winner.

The report cannot measure temperature, battery drain or how natural a movement feels. Record these separately. Compare the same view and quality setting before drawing performance conclusions.

## Measure scene cost alongside frame time

Expand Rendering and active time after leaving the game. Compare frame timing with the mean number of draw calls in each occupied period. A recording shorter than five active minutes shows only the first row. The 10+ row includes all remaining active time. The JSON file includes mean and peak draw calls and triangles for the session, each area and each active period. Counts include the game scene, shadow passes and first-person view model. React menus and the HTML overlay are excluded.

Compare runs on the same hardware, with the same role, camera direction, graphics quality, player count and torch settings. Start at Gallery corridor and face Reception, then turn toward the courtyard. Repeat this pair at the beginning, middle and end of the match. Track any changes in pixel count alongside FPS. An improvement caused by lower resolution can otherwise resemble faster rendering. Collect temperature and battery readings outside the browser. Label short runs as incomplete.

## GPU timing when supported

Select Record local performance and enter a game. Leave and expand Rendering and active time. The hotel pass includes the map, character models and shadows. The hands pass includes the first-person view model. The report shows the number of completed measurement pairs and their mean elapsed milliseconds. The JSON file stores gpu.worldMs, gpu.handsMs, gpu.samples, gpu.status and the number of discarded pairs when available.

The renderer requests EXT_disjoint_timer_query_webgl2 only for recorded runs. It attempts a sample every 15 eligible frames with at most one pair pending. It skips busy queries and rejects clock discontinuities. Unsupported contexts, missing results and pending pairs on exit cannot establish a GPU time. Continue to use the frame intervals and submission counts. GPU timings omit browser compositing, networking, controls and much of the CPU work. Do not convert them into a predicted frame rate.

For a repeatable room exercise run SUSTAIN=1 node tools/room-review.js against a running server. Set NOIR_URL, CHROMIUM_PATH and FRAMES for the origin, browser and capture directory. The tool uses one browser and five WebSocket clients. During the 90-second exercise, clients change aim, crouch and switch their torches. The log checks game time and frame statistics at 30-second intervals. Scripted inputs do not establish human balance.

## Gallery comparison on a phone or desktop

Before joining a room, choose Lite or Full, enable Record local performance and run the 60-second gallery test. No other devices are needed. The test uses a six-character scene with a fixed Journalist camera. Scripted actors turn, aim and crouch. The same poses repeat over three 20-second phases. Team lights enables each role’s normal flashlight behavior, Your light keeps only the local torch enabled, and Lights off disables the torches. Environment lights remain active. Lite projects a single selected remote beam. Full can project several.

The first draw of each phase warms the renderer. The camera and pixel dimensions stay fixed even when the display rotates. A hidden tab suspends sampling. The total measured time may be a little over 60 seconds because the test finishes at a frame boundary. Cancelling leaves the previous saved report intact.

Afterward open View performance report. Compare FPS and the 90th percentile frame interval, then check mean GPU time where the extension is available. The hotel pass includes the characters and shadows. Unsupported timers show Unavailable. Save the JSON for each run. Allow the device to cool and repeat in the opposite quality order. Short, sequential samples can be affected by load, heat and shader initialization.

Normal matches still use adaptive Lite resolution. This test fixes resolution to make comparisons easier and does not measure internet latency, human pursuit or battery life.
