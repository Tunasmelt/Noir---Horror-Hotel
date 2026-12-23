# NOIR 0.16.28 · Flashlight stow and supporting-hand recovery

## Player problem

The earlier inspection pose switched the anatomical right wrist to a mirrored support grip at a single mix threshold. On release or cancellation the light could return immediately while the item and the other wrist were moving into a different pose. A late inspection packet could also arrive after the private carry had passed its hold phase.

## Changes

- A private 0–1 exchange clock lowers the lamp over 105 ms and raises the support wrist over 145 ms; withdrawal takes 130 ms followed by 180 ms of lamp return. A sampled midpoint is rendered below the frustum, so the prop, cuff and right-hand rig do not visibly switch across a single threshold. A boundary tick can add up to one render interval per half. Short holds reverse in place. Reduced motion switches directly.
- The mirrored wrist follows the item's live rotation and position at full support. On release or interruption its last valid camera-relative transform is retained independently of the left wrist. The supporting fingers blend from relaxed authored rotations, and preserve their last target during withdrawal. The separate cuff and physical flashlight model follow the same mode. Clearance folding never raises an already lowered lamp. Severe cuts, planted or paired actions, concealment, crawl and other dedicated contact solvers take priority.
- A currently held Use input may wait at the local carry hold phase for at most about 320 ms of stalled confirmation (plus one render tick). No insert or supporting hand appears until an actual inspection is confirmed. The server still awards once, and a stalled input eventually stows without replay. Cover, assist and low crawl clear inspection.
- The world beam remains governed by the existing shared switch/charge and camera-light system during private inspection. No new asset, geometry, network, inventory, battery-rate or movement changes.

## Deterministic checks

Five new focused tests passed. 131 clock samples at 10/30/60/120 Hz verify the hidden boundary and reverse/return behavior; rapid cancellation, hard reset, reduced motion, independent frozen wrist and late confirmation/timeout are covered. Across six roles, both rig tiers, both items, two screen shapes and two turn extremes (96 samples), the test scanned 878,816 right-hand skinned vertex samples at the exchange boundary: the minimum below-frustum margin on the tested visible-depth vertices was 0.405 m, and the mounted torch endpoints also cleared. The authored opposite-thumb symmetry error at full support remained below 1 mm; the original torch thumb transform was restored exactly. This measures unshaded skin samples and proxy lamp endpoints, not a full sleeve, triangle or pressure-shader collision test. The 16 existing focused support, inspection, pickup and clearance tests also passed.

## Render and release validation

The neutral review shelf renders the installed hand GLBs, cuffs, real pickup props and authoritative shared pickup path at 40 ms intervals. The 32 chosen frames document Full record and Lite portrait battery normal release, plus Full battery and Lite portrait record sprint interruption. Exactly one award remained, the source prop disappeared, and the lamp's final state matched the toggled switch in every journey. The below-frame return boundary is deliberately visually empty in these contact sheets. See the four `previews/InspectionExchange-v01628-*.png` contact sheets and `reports/v01628/inspection-render.json`.

A fresh release extraction passed dependency installation, production compilation, all 336 automated tests and the hotel MCP inventory (37 placements, 14 props). Vite retained its existing large-chunk advisory. The six-player room smoke, pickup ownership tests (20 matches each for five and six clients), and simulated latency checks at 0/80/160/240 ms round-trip delay passed.

The two selected Playwright gameplay journeys passed using software WebGL (not a real-device performance benchmark). Full landscape: award one dossier, turn it while held, toggle the flashlight off, release, and retain both the award and switch state without console errors. The restored torch is visible in the release capture. Lite 393×820 portrait, touch and reduced motion: award one battery, hold, release and retain exactly one charge. The three `Gameplay-*.png` captures show these checkpoints. The entire Playwright suite was not rerun.

## Limitations

The exchange deliberately uses the same separate first-person depth pass and mirrored grip approximation. During the transition some cuff, support-finger or scenery intersections may still occur; no anatomical collision simulation or physical flashlight movement is performed. The local world light still comes from the camera mount when the prop is visually stowed, as before. The 480×320 Full software browser capture also shows that the practice HUD overlaps the upper dossier at that small viewport; screen-edge readability is a proposed follow-up, not a resolved issue. Physical-device and human multiplayer playtests remain outstanding.
