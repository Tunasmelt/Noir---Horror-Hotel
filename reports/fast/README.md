# Fast graphics validation

Fast targets 45–60 FPS. These are production build measurements from Chromium using SwiftShader software WebGL. The game runs the regular match and animation code. The renderer combines visible geometry into a world pass and a separate first-person pass. The HUD stays at display resolution. The 3D buffer has a 400-pixel long edge. The tradeoffs include coarser textures and silhouettes, simpler flashlight shading, no dynamic shadow maps and reduced fine animation detail.

## Six-seat gallery

[Exported performance report](gallery.json) · [Report screenshot](gallery.png)

A scripted gallery test held the view at 400 × 250. Five remote characters turned and crouched over three 20-second phases. The report counted 3,558 frame intervals in 60.05 seconds, averaging **59.3 FPS**. Two intervals exceeded 50 ms. The longest took 67 ms. The renderer averaged two draw calls and 38,012 triangles per frame. GPU timer queries were unavailable.

| Lighting | FPS | 90th percentile frame interval |
| --- | ---: | ---: |
| Team lights | 58.8 | 17 ms |
| Local light | 59.5 | 17 ms |
| Lights off | 59.5 | 17 ms |

## Moving matches

Each 12-second run uses a 1280 × 720 browser viewport, one keyboard-controlled seat and five bots. Inputs include walking, turns, crouching, strafing and switching the torch off and on. The probe counts intervals only on display callbacks with submitted WebGL geometry. The private room uses a local WebSocket connection. Public internet latency and physical device performance remain separate checks.

| Mode | Run | Buffer | Intervals | FPS | 90th percentile | Over 50 ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Local bots | 1 | 400 × 225 | 697 | 58.01 | 17 ms | 1 |
| Private room | 1 | 400 × 225 | 678 | 56.42 | 17 ms | 2 |
| Local bots | 2 | 400 × 225 | 659 | 54.84 | 17 ms | 6 |
| Private room | 2 | 400 × 225 | 679 | 56.51 | 17 ms | 1 |

The second pair followed a buffer growth safeguard for large meshes. Averages met the target in these scenes. Occasional longer frames remain. The test does not establish a minimum of 45 FPS on every device.

## Reproduce

Run each probe separately after a production build. Use Playwright Chromium or set CHROMIUM_PATH to a compatible executable.

```sh
npm run build
MOVING=1 node tools/frame-check.mjs auto
ROOM=1 MOVING=1 node tools/frame-check.mjs auto
TEST_GRAPHICS=fast TEST_SHOTS=/tmp/noir-gallery npm run test:browser -- tests/benchmark.spec.js
```

The portable production build passed along with 399 Node tests and nine Chromium checks across the benchmark, Fast, bot, input, performance and settings suites. The six-role gallery uses scripted poses. The moving tests use live bot decisions.
