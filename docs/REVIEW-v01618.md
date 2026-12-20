# NOIR 0.16.18 · First-person capture and rescue

Before and after · 18-second comparison · [Previous review](REVIEW-v01617.md)

In the previous rescue the helper reached above the investigator’s shoulders. A single estimated point also made both hands move as a pair when the investigator was off centre.

## What changed

The acting player now uses the same shoulder reference as the observer. Each side projects separately into the hand camera. The Silencer closes the fingers more tightly than a rescuer. During rescue the view drops 31 cm as the helper bends. Moving out of reach before contact cancels the rescue. The camera releases the bend within 220 ms. The investigator sees the other player lean toward two points based on the investigator’s eye height. The receiver’s body is cropped in first person, so these points are approximate.

The flashlight lowers during an assist. On a successful rescue the investigator’s local beam returns with the wrist during the first 320 ms of standing. Automatic recovery skips the switch animation. Reduced motion removes the additional bend and pitch and restores light immediately. No changes were made to server reach, scoring or contact timing.

## What the checks establish

- Both versions commit at 320 ms for capture and 400 ms for rescue. In the interrupted replay the partner leaves reach 200 ms into the action. No capture is recorded.
- Across six hand rigs, two graphics tiers, three distances, three target directions, three viewing angles, two screen shapes and both motion settings, 2,334 visible middle-finger joint samples aligned within one pixel of the projected targets at contact. This measures screen-space alignment. It does not test every fingertip against clothing. Narrow screens can crop the outside arm.
- The video compares scripted Lite WebGL runs at normal and half speed, without interface overlays. Each run uses 150 frames at 40 ms simulation steps with local snapshot playback. Positions are reset for each viewpoint. The interrupted reach deliberately steps the target across the distance limit. Chromium software rendering and phone emulation leave device frame rate, comfort and human multiplayer behavior unverified.

## Reproduce

Run npm ci, npm run build and npm test. Start npm run dev with Chromium installed and run node tools/first-assist.js in another terminal. Choose a separate FRAMES directory per run. Set SAMPLE=1 for selected frames, QUALITY=full for Full, PORTRAIT=1 for the phone viewport or REDUCED=1 for reduced motion. NOIR_URL and CHROMIUM_PATH override defaults. Run against 0.16.17 to reproduce the baseline. The comparison clip and still are in previews.

## Verification

The production build and 282 unit tests passed. Six clients synchronized capture, rescue and flashlight state. Latency tests passed at 0, 80, 160 and 240 ms injected round trip. The initial two-browser countdown exceeded its wait and a control room advanced too slowly during a concurrent 44-client test. In separate reruns the 44 clients passed, as did the invite/reconnect and capture practice journeys. Performance under overlapping rendering load remains open. Temporary frame dumps were lost during a workspace restart. The clip, still, scripts and fresh rerun logs are included.
