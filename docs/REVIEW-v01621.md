# NOIR 0.16.21 · Crouch and corner peek

[Previous sprint review](REVIEW-v01620.md)

In Solo practice select Corridor. Switch on F, hold C to crouch, then Q or R to peek. Release both keys to stand upright. Hold C, Shift and W to walk in the crouched stance: stamina stays full rather than starting a sprint. Repeat in a private room while someone watches from a different angle.

## Changes

- Peek uses the existing player position and an obstruction-aware 0.45 m sideways camera sweep. The input eases at normal motion settings; reduced motion keeps the lateral offset and disables the peek roll. Hiding, injury, capture, camera, vault and partner contacts cancel the visual lean immediately. Teleports and player identity changes discard residual intent.
- Lamp clearance samples from the displaced camera instead of the unshifted capsule; the spotlight mount also sweeps toward the eye to stay on the clear side near an edge. The mount returns to the ordinary position when peeking ends.
- The crouch blend follows the eye-height response and draws the view-model arms inward. Close walls and interaction poses retain priority; lamp grip transforms are preserved.
- Teammates bend through the spine in the actual view direction, with a partial head counter-rotation. Feet and movement centre stay planted rather than rolling the whole model. The first-person cropped body shares the same torso adjustment.
- No changes to server-authoritative movement, resource rules, objective timing or interaction origin; no new runtime dependencies.

## Verification

The prior release was extracted, edited source and tests were overlaid, and a clean npm ci, production build and all 298 Node tests succeeded.

- 5,216 sampled side peeks: all sampled light origins were outside solid geometry; 306 had a clearance difference greater than 0.1 when checking from the shifted rather than unshifted centre. An explicit near-wall test also verified the mount retreat (the regular peek grid did not trigger retreat).
- 96 direct spine samples across six roles, Full/Lite, four view directions and both lean sides preserved the foot anchors.
- 36 animated idle/crouch/sneak cases across the same roles and tiers checked head displacement and feet, with 180 lamp-relative fingertip proxy samples within the existing fit tolerance. These are skeletal/proxy measurements, not whole-skin collision guarantees.
- Six-client transport smoke passed. Injected round-trip delay of 0/80/160/240 ms passed. 44 simulated clients across eight rooms passed isolation, rejoin, travel and input acknowledgement; p95 simulation input acknowledgement 43 ms in that run.
- The existing bundle-size advisory remains. Software-rendered browser validation is not evidence of a physical phone's frame rate or of comfort during human multiplayer.

## WebGL gameplay

Four Playwright journeys passed against the production build in Chromium with software WebGL: general practice/camera/cast controls; two-player room reconnect, crouch and lean synchronization, sprint and leave; Lite crouch and both peeks plus keyboard-controlled reduced-motion portrait; Full crouch and both peeks. The two posture journeys assert visible image differences for standing/crouch and left/right lean, stamina remaining at 100% while crouch-moving with Shift, light retained and canvas cleanup. Screenshots were visually inspected.

## Gameplay captures
- [Full crouch](../previews/CornerPeek-v01621-Full-Crouched.png)
- [Full left peek](../previews/CornerPeek-v01621-Full-Left.png)
- [Full right peek](../previews/CornerPeek-v01621-Full-Right.png)

- [Lite crouch](../previews/CornerPeek-v01621-Lite-Crouched.png)
- [Lite left peek](../previews/CornerPeek-v01621-Lite-Left.png)
- [Lite right peek](../previews/CornerPeek-v01621-Lite-Right.png)
- [Lite portrait with reduced motion](../previews/CornerPeek-v01621-Portrait-Reduced.png)

Report logs: reports/v01621. The broader browser suite, physical hardware, touch lean gameplay and human multiplayer still need direct playtests. Reduced-motion portrait was exercised with keyboard input at the portrait viewport, not physical touch.
