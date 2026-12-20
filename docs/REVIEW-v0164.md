# NOIR · The Hollow Hotel · 0.16.4

Gameplay and report · [Device guide](DEVICE.md) · [Previous review](REVIEW-v0163.md)

## Window visibility

The earlier 640 × 400 comparison reproduced two differing pixels in Rescue practice. Isolating batches traced the discrepancies to distant window glass and metal bars. The normal camera pass now retains these surfaces when checking walls, with Lite metal bars batched together on each floor. Other screened meshes get a tighter bounding box check after the initial sphere test. No collision or lighting rules changed.

Each test renders a fixed view twice on the same Chromium software renderer, with wall screening enabled and disabled. All 48 ground-floor views matched exactly in all four runs. The comparison covers fixed camera positions without player models. It does not cover every angle or animated frame.

| Quality | 320 × 200 | 640 × 400 |
| --- | --- | --- |
| Lite | 48 passed | 48 passed |
| Full | 48 passed | 48 passed |

## Rendering cost

The opt-in report now shows average draw calls and triangles, with breakdowns for active minutes. JSON also includes peak counts and area statistics. The benchmark checked the in-game counters against WebGL submissions across the hotel, shadows and first-person passes.

| Six-role Lite view | Draw calls | Triangles | Median render and readback |
| --- | --- | --- | --- |
| Gallery | 675 → 657 | 318,034 → 312,192 | 324 → 327 ms |
| Courtyard | 209 → 196 | 128,601 → 121,821 | 111 → 108 ms |
| Gallery repeat | 675 → 657 | 318,034 → 312,192 | 295 → 355 ms |

Previous code and current code ran at 640 × 400 in the same environment. Each view discards two warm-up frames and measures eight. The GPU readback forces completion. Submission counts fell, but the timing sample shows no consistent speedup. Test actual GPU hardware before drawing conclusions about playability.

## Route timing and multiplayer

The 16 simulated routes used five or six seats, two paths, both initial gates and two pursuit conditions. All completed three escapes. The pursuit script adds a planned capture and controls one person at a time. These times measure scripted routes and cannot estimate win rates.

| Route | No pursuit | Scripted pursuit |
| --- | --- | --- |
| North Arcade | 53.16 s | 67.56 s |
| Guest suites | 59.76 s | 74.16 s |

Gate choice and seat count made no difference in this exercise. Speeds, role abilities and capture ranges are unchanged. Both group sizes also completed live loopback routes with and without pursuit. The six-seat smoke test covered torch state, movement, interactions, capture and rescue. Four injected delay levels passed through 240 ms round trip.

The local stress test handled 19,289 inputs across eight rooms and 44 scripted clients. The 95th percentile input acknowledgement took 41.8 ms. Room isolation, reconnect and final acknowledgements passed.

## Release checks and remaining work

A clean install and production build passed, with a size warning for the Three.js bundle. All 237 automated tests and eight selected browser journeys passed. The browser checks covered reconnect and torch state, battery inspection, the desk bell, looking down and crouching, the kitchen passage, portrait and landscape report export, and delayed hand loading on both qualities.

The short phone-sized practice check measured 8.4 FPS. The six-seat check used one rendered Detective and five WebSocket clients and measured 1.4 FPS. Both ran with software rendering during other checks. These numbers indicate poor performance in this environment. No physical phone, GPU benchmark, sustained thermal test or human match was available. Prioritize a hardware run in Gallery corridor before changing the quality defaults.
