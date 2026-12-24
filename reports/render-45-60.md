# Frame pacing and Lite rendering

The target is 45–60 rendered frames per second during a six-seat round. On a 60 Hz display that allows 16.7–22.2 ms per frame on average. Default and maximum rendering speed is 60 FPS. The 25 Hz server, input sampling and game rules are unchanged.

## Repeatable camera comparison

The baseline was 074fbf3. Both runs used Chromium software WebGL, Lite at 640 × 400, six occupied roles and the same scripted poses in `tools/render-cost.js`. Times include synchronous GPU readback. The second forward view follows a 180° turn and return.

| View | Draw calls before → after | Triangles before → after | Median ms before → after |
| --- | ---: | ---: | ---: |
| Forward, all torches | 594 → 525 | 233,557 → 207,605 | 208 → 189 |
| Reverse, all torches | 138 → 135 | 52,017 → 51,897 | 60 → 61 |
| Forward again | 594 → 525 | 233,557 → 207,605 | 213 → 184 |
| Forward, local torch | 578 → 509 | 216,722 → 190,770 | 230 → 190 |
| Forward, torches off | 530 → 461 | 174,206 → 157,276 | 206 → 172 |

The optional mesh wall-screening comparison returned zero changed pixels across 48 views. This checks the screening toggle within the current build. Character simplification intentionally changes distant silhouettes. Check a physical GPU during movement, particularly at the three- and four-metre detail transitions.

## Gameplay checks

Eight production Chromium checks covered bots, mixed rooms, settings, phone rotation, controller input and the investigator view. The 44-client loopback stress test passed across eight rooms. Unaffected rooms ran at 24.85 Hz. That measurement describes server scheduling only.

The production five-bot probe used a 1280 × 720 viewport with adaptive Lite. Both builds ended at 600 × 337. Across 34 rendered intervals the mean rose from 7.26 to 7.82 FPS and the median interval fell from 117 to 92 ms. The 90th percentile worsened from 217 to 250 ms. This short software-rendered sample still has long stalls and does not establish 45 FPS on a player device.
