# Lite and Full rendering review

Baseline commit b361b19. Fast remains the default. Lite and Full continue to use the Three.js renderer with their own materials, textures, light budgets and shadow maps. Neither switches to Fast when frame rate falls.

## Implementation and sources

- The [Three.js shadow guide](https://threejs.org/manual/pages/shadows.html) explains the extra rendering pass per shadow-casting light. NOIR reuses a simplified index buffer for eligible character silhouettes. The [shadow callbacks](https://threejs.org/docs/pages/Object3D.html) change the draw range only for the depth pass and restore it before normal rendering. Close interactions, vaults and cover poses keep the original geometry.
- The [Three.js instancing documentation](https://threejs.org/docs/pages/InstancedMesh.html) and [MDN guidance on WebGL batching](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) informed the Full floor changes. Repeated solid colours use instance attributes. Immutable opaque decorations share batches across a floor. Transparent groups and shadow casters retain their original zones.
- [Arm's graphics profiling guidance](https://developer.arm.com/community/Arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/Arm-mobile-studio-2023-5) discusses wasted draws behind other objects. The camera can skip a prop fully behind a solid wall while a light can still see its shadow caster. The test compares the same camera render with and without the mesh visibility checks.

## Reproducing the checks

Run `npm run dev` and use `COST_QUALITY=lite node tools/render-cost.js` and its `full` counterpart separately. Use `WALL_WIDTH=320 WALL_QUALITY=lite node tools/wall-review.js` and repeat in Full. The fixed-camera probe uses six scripted roles at 640 × 400. It forces GPU completion with a pixel readback. It measures the cost of one frame, including synchronization overhead.

For gameplay, run `npm run build` and `MOVING=1 node tools/frame-check.mjs lite full`. This probe uses a 1280 × 720 viewport, one scripted player, five bots, adaptive resolution and 12 seconds of keyboard input per mode. The player and bots can follow different paths between runs because inputs are timed against the browser clock. Compare the fixed camera for repeatable counts.

## Results in Chromium with software WebGL

The Full renderer shades opaque surfaces in near-to-far order within explicit render groups. Its materials skip direct lighting contributions when Three.js has already determined the light contributes zero. An experimental Lite run with those same settings fell to 8.49 FPS. Lite retains its previous material sorting and shading, along with the new geometry and occlusion work.

The measurements below show baseline → updated results. Times vary across runs and views. The main repeatable improvement is the reduction in calls and triangles. The reverse view includes the turn away from the other actors. The return view checks that geometry comes back after the turn.

| Mode | View | Draw calls | Total triangles | Shadow triangles | Median ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Lite | Team lights | 525 → 432 | 207,605 → 155,344 | 50,329 → 26,584 | 189 → 187 |
| Lite | Reverse | 135 → 132 | 51,897 → 41,496 | 17,003 → 6,638 | 60 → 67 |
| Lite | Return | 525 → 432 | 207,605 → 155,344 | 50,329 → 26,584 | 178 → 161 |
| Lite | Local only | 509 → 416 | 190,770 → 148,874 | 33,494 → 20,114 | 191 → 158 |
| Lite | Lights off | 461 → 368 | 157,276 → 128,760 | 0 → 0 | 179 → 153 |
| Full | Team lights | 916 → 693 | 849,576 → 546,089 | 380,338 → 233,252 | 915 → 690 |
| Full | Reverse | 364 → 343 | 368,806 → 251,014 | 274,652 → 168,644 | 223 → 227 |
| Full | Return | 916 → 693 | 849,576 → 546,089 | 380,338 → 233,252 | 891 → 716 |
| Full | Local only | 752 → 529 | 644,738 → 420,348 | 175,500 → 107,511 | 870 → 682 |
| Full | Lights off | 677 → 454 | 534,780 → 351,468 | 65,542 → 38,631 | 857 → 697 |

## Five-bot moving samples

| Mode | Final drawing buffer | Baseline FPS | Updated FPS | Baseline p90 → updated p90 |
| --- | --- | ---: | ---: | ---: |
| Lite | 450 × 253 | 15.56 and 15.65 | 15.87 | 117 and 100 ms → 100 ms |
| Full | 576 × 324 | 1.38 | 2.13 | 900 ms → 517 ms |

The Lite frame rate difference is too small to call a meaningful gain. Full improved in this run but was still too slow for comfortable play on SwiftShader. Its moving sample included just 17 baseline and 26 updated frames. These results do not verify 45–60 FPS in Lite or Full. For a device that struggles with them, [Fast](../fast/README.md) remains the tested lower-cost option.

## Regression checks

The wall-visibility check compared 48 camera views in each graphics mode at 320 × 200. No pixels changed when toggling the optional per-mesh wall test. This comparison does not cover every possible viewpoint or compare the artwork across versions. The test suite also covers the near and far camera ranges across shadow passes, custom shader hooks, explicit render order and camera-hidden shadow casters.
