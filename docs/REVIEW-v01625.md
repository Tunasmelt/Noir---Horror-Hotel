# NOIR 0.16.25 · First-person clothing and knee fitting

The focus is the downward Body practice view: the cut garment previously lost complete triangles whenever a vertex crossed the collar or arm cutoff. The moving thighs and knees could also lose volume during a crouch or sprint. This update is limited to the private body rendered under the first-person hands.

## What changed

- `bodyClothing.js` clips the actual triangles at the 1.37 m rest-height limit and 0.26 summed arm influence. Edge intersections reuse indices on adjacent triangles and interpolate positions, UVs, vertex colors, normalized normals/tangents and all existing morph deltas. Joint indices are not treated as numeric coordinates: crossing points combine the original joint influences and retain the four largest normalized weights. The old local body offset and eye clearance are preserved.
- Covered skin is excluded above 0.32 m in the private view. The original model builder already removed most obscured skin; this additional rule prevents newly retained partial arm/torso triangles from appearing through the garment. Three roles retain the existing ankle skin. The separate hand meshes, shoes, remote bodies and original model assets are unchanged.
- Two new position-only morph fields on the private trousers and fitted outfits restore a little knee volume as the final thigh/shin bend increases. The contribution tapers to zero outside the knee region and is bounded by 12 mm in bind space. It is updated after the sole-placement solve, including reduced-motion and return-to-view poses. Silencer's independent overcoat retains its original sway and follow shapes.

## Deterministic verification

Three new tests check exact height clipping and shared edge intersections, partial sleeve retention with normalized categorical joint weights, and all six roles in Full and Lite. In the twelve rigs, visible meshes retained matching attribute and morph lengths with 3,012 new cut vertices; the maximum knee-field displacement was 12 mm and the peak crouch correction weight reached 1.0. The existing eye-clearance test still requires every sampled sprint collar vertex to remain behind the eye. All footwear indices are unchanged.

The earlier foot tests passed: 10,368 full shoe scans across walking, sprint, crouch, limp and stance, and 3,840 turn/boundary scans. Minimum sampled floor gaps were +1.57 mm in the main scan and -2.48 mm in the boundary scan, within their original tolerances. The foot solver, camera, shared movement capsule, server rules, remote rig, and footstep sound are unchanged.

The clipping operation is rest-space; poses use four-influence linear blend skinning. Newly generated seam vertices can deviate slightly from the animated parent edge. The knee correction is a bounded shape approximation, not physical cloth simulation, self-collision detection, or a guarantee of zero intersections. No new downloaded assets are required.

## Rendered inspection

[Full cast body study](../previews/Clothing-v01625-Cast-Full.png) · [Lite cast body study](../previews/Clothing-v01625-Cast-Lite.png). The same original GLBs, private crop, animation and sole solver were rendered from an eye-height camera over a neutral floor in a fixed standing, sprint and crouch pose for every role and tier. All 36 frames rendered without page or shader errors. This is a simplified rig study, not actual hotel gameplay or a GPU performance benchmark.

The [standing](../previews/Clothing-v01625-Full-Standing.png) and [sprint](../previews/Clothing-v01625-Full-Sprint.png) frames are actual Full Gallery Body practice captures using keyboard input and the production bundle. The patterned material at the Detective's jacket opening is part of the original suit texture, not a skin overlay. Some hard folds and angular knee silhouettes remain, particularly on the decimated Lite clothing and Medic's deep crouch; the Silencer's heavy overcoat can still overlap trousers. These captures are not a measured before/after pixel comparison, nor proof of intersection-free deformation.

## Clean build and multiplayer regression

A clean extraction of 0.16.24 with the changed source passed npm ci, production build and all **319 Node tests**. The optional hotel MCP verification passed for 37 placements and 14 props. Editable character exports were regenerated and the six-role checks verified eight clips, both 90-degree turn orientations, and all investigator hair strands. The original GLBs are unchanged. The existing Vite large-chunk advisory remains.

The six-client room smoke passed, including torch and aim, sprint trail, vault impact, reception bell, receiver, kitchen panels, lift, generator, roles, stamina and disconnects. Injected RTT 0/80/160/240 ms passed. A stress run with eight isolated rooms and 44 loopback clients processed 18,029 inputs over 17.99 seconds; all clients moved, rejoined and acknowledged final input. The simulated input-to-acknowledgement p95 was 73.4 ms. These checks overlap with software-rendering and other automated work, and are not physical networking or human playtest measurements.

## Production browser checks

The first Lite journey timed out at 45 seconds while preparing hands and the flashlight, before Body practice. The Full journey reached Body practice, captured standing/sprint frames, depleted stamina and passed the frame-difference check. It then timed out after 45 seconds of waiting for stamina to return to 100 (last observed 85). The software-rendered browser was running alongside other checks during this attempt. The specific cause of the recovery timeout was not established; the unchanged shared stamina logic passed its deterministic and socket tests. The original failure is recorded in reports/v01625/browser-initial.log.

The Lite retry passed every assertion (1.2 minutes test time) using software Chromium at 480×320 with an extended 90-second expectation timeout and the original production bundle. It verified standing/sprint frame difference, stamina recovery, crouch, looking away and re-entry, 393×820 portrait with reduced motion, and Leave cleanup with no page errors. [Lite crouch](../previews/Clothing-v01625-Lite-Crouch.png) · [Portrait reduced motion](../previews/Clothing-v01625-Portrait-Reduced.png). This was keyboard-driven portrait emulation, not a touchscreen or physical-device test.

To repeat the software-review profile: set CHROMIUM_PATH if needed and run `npx playwright test -c playwright.software.config.js tests/footPlacement.spec.js`. The default production browser configuration is unchanged.

The Full retry also passed all original journey assertions (3.5 minutes test time) with the same supplemental 480×320 software profile, including sprint recovery, crouch, looking away, return to the body and Leave. [Full crouch](../previews/Clothing-v01625-Full-Crouch.png) · [Full re-entry](../previews/Clothing-v01625-Full-Reentry.png). Both initial timeout results are retained: the longer software checks do not mean the original default-resolution browser test passed or establish a physical device FPS target. The game already caps each practice simulation step at 0.1 seconds; a very slow renderer can therefore extend recovery in wall-clock time. No production timeouts or simulation behavior were changed.

The selected clothing browser journey was rerun, not the entire Playwright suite. Multiplayer validation for this release used simulated sockets; physical devices and human group play remain outstanding.
