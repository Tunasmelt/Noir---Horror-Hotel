# 0.16.10 · First-person door contact

Door grip from both sides

## Kitchen inspection

The previous wrist turned the same way from both sides of the handle. The first trial of projected rotation also placed the cuff over the fingers on the Kitchen side. The final wrist sits lower and follows the projected lever slope. The grip pad stays at the contact point as the handle moves. Rotation is bounded as the panel turns edge-on. Closing uses the original spring return on the jamb.

The silent comparison video uses the same scripted Detective camera and input timing on both builds. Its two 46-frame passes show opening and closing from the Gallery and Kitchen. The ending replays the opening grips at quarter speed. Source frames advance 40 ms at a time, independent of browser speed. The scene uses the live hotel mesh and the first-person rig. This is an isolated interaction rehearsal.

## Contact measurements

At 280 ms into each gesture the tests sampled six role rigs, both model tiers, all four doors, two sides, two actions and two aspect ratios. All 384 projected anchors were within 0.01 pixels of the target, including the wrist position clamp. The test checks the midpoint between opposing grip pads for a lever and the index reference point for a return. It does not measure full skin penetration, finger pressure, arbitrary camera angles or every instant of the swing.

The right-hand light anticipates moving panels up to 80 ms ahead. Two samples 40 ms apart missed a fast edge in the clearance test. Sampling every 10 ms covered that case. A paused panel is checked at its actual position. This is a sampled barrel path and the wrist still eases into the pose. Some overlap may remain in very close passes.

## Shared interaction

The first use reserves the latch and the server rechecks competing requests. An interrupted approach cancels before grip. After grip the door can finish moving independently. A regression initially prevented a quick reversal. The operator can now reverse at contact while the other player waits until release. The test for an interrupted opening or closing includes capture, vault, exit, loss of the gesture and moving away.

Five- and six-seat loopback rooms sent competing Kitchen requests. Each observed one operator, rejected a close while the threshold was occupied, moved two investigators in opposite directions and paused the closing panel against a player. It finished closing after the player stepped clear. Separate Security runs reached the rooftop and intercepted the runner respectively. The two pursuit routes each recorded a capture and three escapes.

## Reproduction

After npm ci, run npm test and node tests/lever-room.js. With npm run dev active, run node tools/lever-review.js with a separate FRAMES directory per run. Use QUALITY=lite at 640 × 360 and PORTRAIT=1 at 393 × 820, then QUALITY=full at 640 × 360. Set CHROMIUM_PATH and NOIR_URL if needed. The accompanying reports include the baseline and final pose timelines. Inspect the original image samples in reports/lever-v01610.

The clean build passed 256 unit tests. The stress exercise used 44 scripted clients in eight loopback rooms. Rendering used software WebGL. Hardware performance, human play and remote hand contact under internet delay remain open.

Seven production browser journeys passed, covering evidence and blackout, pursuit and vault, staff shutter controls, Kitchen traversal in both directions, a phone performance report and delayed hand loading in both modes. All three 92-frame interaction sequences completed opening and closing from each side.
