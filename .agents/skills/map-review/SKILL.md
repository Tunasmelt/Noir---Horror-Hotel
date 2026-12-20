---
name: map-review
description: Add a NOIR hotel prop, check its placement and preserve navigation.
---
Read docs/HOTEL.md. Identify the floor, support height, room, object origin and approach. Add a reusable model in src/engine/props.js and a stable entry in shared/placements.js. Run npm run props. Inspect the catalogue and exported mesh bounds. For furniture, update the shared solid footprint, then run node --test tests/hotel.test.js tests/chase.test.js tests/assets.test.js. For a pickup, walk the interaction in solo practice and test competing players. Render the room in Full and Lite. Check egress, hiding and vault clearance. Record the result in docs/REVIEW.md.

For stacked items test the support immediately below each side. A global bounding box can hit straps or a handle and miss the actual bearing surface. Inspect the gallery at shot 520, the basement at 620 and the roof at 820 using tools/presence.js. Verify both tiers before exporting.

From 0.10 onward regenerate the lobby plan with npm run plan. Rebuild the Full scene audit before running tests/north.test.js. Check gate visibility and collision on both sides, including the walls next to open frames. Run tests/route.test.js and node tests/route-room.js. Preserve a route through the suites if the arcade is covered. Test the map on a narrow screen. Label locked doors in the renderer and on the plan.

For Reception changes, run node --test tests/house.test.js and node tests/foyer-room.js. Inspect shots 1400 and 1500 in tools/house.js. Verify each shutter switch stays visible with Security open and the central crossing lane stays clear. Keep both the SVG and the survey in sync with the hinge.

Test the two north dressers against the rendered case bounds. Keep the east route at Z −19.5 clear. Inspect the room programme, opening drawer and floor-height sightline in tools/guest.js. Play through a rescue with node tests/guest-room.js.

The linen entrance also needs a cut in the enamel surface in src/engine/north.js. Verify all eleven north gates. Keep both paths near the washer clear. Use shot 1029 in tools/service.js to check the remote view against the first light.

For the basement, inspect each opening in both directions using the rendered inventory. Keep the west tank approach, east workbench route and locker exits clear. Use the lift crowd test after collision changes.

For exterior changes run node tests/route-room.js and NOIR_PURSUIT=1 node tests/route-room.js. Keep the inner paths beside the fountain passable. Check radio contact, both threshold prompts and the reduced-motion gate state. Inspect frames 1210 and 1310 for silhouette contrast.

For whole-hotel changes run node --test tests/survey.test.js tests/finale.test.js after refreshing the inventory. Compare the actual geometry with the walkable grid. Inspect tour frames 1908 and 2008. Run node tests/latency.js and the production browser test for walking through the kitchen passage. Record device tests separately from simulated delay.
