# NOIR · The Hollow Hotel · 0.16.3

Rendering comparison · Round report · [Field tests](DEVICE.md) · [Previous review](REVIEW-v0162.md)

## What changed

A skinned character used to draw even outside the camera and flashlight cones. Each joint now contributes to a conservative bound for the final animated pose. The camera and each shadow pass can reject a mesh independently. A separate visibility check skips scenery when one full-height wall covers its entire footprint. The check leaves shadow casters alone.

The private performance report includes captures, rescues, escapes, elapsed game time and objective progress. A report from an early exit stays incomplete. Match time now clamps a floating-point remainder to zero on tick 22,500. No movement speed, capture range or rescue timing changed.

## Repeatable render comparison

With npm run dev running, run node tools/render-cost.js using a Playwright Chromium installation. Set CHROMIUM_PATH for a custom executable. To reproduce the baseline, copy this tool into the 0.16.2 project. The harness uses the same six-role opening state, Journalist camera, Lite graphics, reduced motion and 640 × 400 canvas each time. It looks forward, backward, then forward again. Each view discards two warm-up frames and counts eight samples. Readback waits for rendering to finish and adds measurement overhead.

| View | Draw calls before → after | Triangles before → after | Median render and readback before → after |
| --- | --- | --- | --- |
| Gallery | 1,132 → 675 | 453,257 → 318,034 | 391 → 367 ms |
| Courtyard | 385 → 209 | 361,763 → 128,601 | 152 → 123 ms |
| Gallery repeat | 1,132 → 675 | 453,257 → 318,034 | 364 → 338 ms |

See the raw baseline and current measurements. Work counts include hands and shadows. Timings are from short Chromium software runs and vary under load. The six actors share one renderer in this comparison.

## Gameplay verification

A clean install, production build, 235 automated tests and eight selected Playwright checks passed. The Three.js production chunk still triggers a bundle-size warning. Full and Lite tests checked every skinned vertex of six roles in five sampled poses. Five- and six-seat movement simulations ran through all 900 seconds of game time without extraction. These were accelerated tests without rendering. Both scripted group sizes also completed the escape route with and without pursuit over loopback sockets.

Eight local rooms with 44 scripted clients handled 19,377 inputs. All clients moved and acknowledged their final inputs. The 95th percentile input acknowledgement took 41.5 ms on loopback. Injected delays up to 240 ms round trip passed torch, vault and capture checks.

Short, separate production captures averaged 7.8 FPS in phone-sized practice and 2.3 FPS with one browser and five scripted guests. Software rendering remains too slow for comfortable play here. The single Medic capture is a functional report check. Use physical devices, public networking and human groups for sustained performance and gameplay balance.

## Open visual check

An extra strict comparison of the same scene with and without wall screening found two pixel differences across 48 ground-floor views at 640 × 400. Both pixels were in Rescue practice. At 320 × 200 one pixel differed in Security and one in Rescue practice. Drawing the solid walls first did not eliminate them, so that experiment was discarded. The strict test remains red. The comparison uses reduced motion and holds scene time fixed. See 640 × 400 and 320 × 200. Run node tools/wall-review.js against the development server to reproduce the 640 × 400 check. Investigate thin geometry and window edges during the next hardware pass.
