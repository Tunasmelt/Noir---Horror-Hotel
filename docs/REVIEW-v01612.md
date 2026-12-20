# 0.16.12 · Watching a teammate pick up evidence and batteries

Room 102 and basement comparison

## What a player sees

In 0.16.11 the server removed the object while a spectator was still watching the reach. Both items vanished for two 40 ms samples and reappeared near the outstretched hand. On the new build the same mesh remains visible from the shelf through the lift. The Detective straightens, bends the elbow and draws the object toward the coat. The record uses a looser grip than the battery.

The comparison video uses two scripted Lite views at 640 × 360 each. It plays at normal speed and repeats at quarter speed. The 25 Hz sampling rate measures simulation steps. It does not measure rendering performance.

## Measurements

| Detective replay | 0.16.11 | 0.16.12 |
| --- | ---: | ---: |
| Extra gesture delay on the first award packet | 85 ms | 0 ms |
| Missing samples per pickup between award and stow | 2 | 0 |
| Middle finger joint to hip at 680 ms, record | 835 mm | 347 mm |
| Middle finger joint to hip at 680 ms, battery | 738 mm | 346 mm |

Both quality modes passed the visibility and timing checks. Tests on six rigs in both modes sampled the finger joint at 320 ms, checked the grip anchor during the carry and required the joint to finish within 420 mm of the hips at 680 ms. The worst sampled distance was 400 mm rounded. This is a pose test across the cast. Character permissions remain unchanged.

Five and six WebSocket seats raced for the Room 102 record. Each room awarded it once. All 40 samples from the passive observers agreed with the received pickup clock and ownership state. Injected observer delivery delays were 40 and 120 ms with up to 12 ms of jitter. This test keeps driver inputs local. Zero extra animation delay still leaves the network transit time.

Both prop types were tested with stale simultaneous offers, leaving range, turning away, capture, hiding and vaulting before contact. After cancellation another player could take the item. The extended six-seat test also verified a single battery transfer after draining the flashlight. The stress run used 44 simulated clients across eight rooms.

## Reproduction and limits

Run npm ci, npm run build and npm test. Run node tests/pickup-room.js. With npm run dev active, run node tools/observer-collect.js twice using separate FRAMES directories and QUALITY=lite or QUALITY=full. Set NOIR_URL and CHROMIUM_PATH as needed. Use BASELINE=1 for the old server only. The reports/collect-v01612 timelines use metres for positions, milliseconds for lag and millimetres for the joint gap to the original shelf target. That gap grows after pickup by design.

The replay covers the Room 102 desk and a low basement crate. The item shrinks near the coat to suggest storage. There is no simulated fabric pocket or per-finger collision. Scripted Chromium used software WebGL. Physical phone performance, real internet play and human assessments remain open.

## Build verification

The clean production build passed 262 unit tests and five targeted Playwright checks. Browser coverage included blackout and evidence collection, chase and retry, battery transfer with six hand models, keyboard inspection of a record, and portrait touch inspection of a battery with reduced motion. See reports/browser-v01612.txt and reports/clean-extraction-v01612.txt.
