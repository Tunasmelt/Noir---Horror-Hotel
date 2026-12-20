# NOIR · The Hollow Hotel · 0.16.6

Gallery comparison · Moving replay · [Hardware test instructions](DEVICE.md) · [Previous published review](REVIEW-v0164.md)

## Local hardware comparison

This build includes the 0.16.5 timing work and adds a one-minute test to the React lobby. Enable Record local performance and run the Gallery test. The browser renders six scripted characters. The three phases use the same camera and pixel dimensions for 20 active seconds each. It takes slightly longer in real time because initial rendering and hidden intervals are excluded. Results stay local and can be exported as JSON.

Measurements are per phase. The WebGL timer extension is optional. When available, it measures the hotel pass including shadows and the first-person hand pass separately. The renderer checks results asynchronously and discards invalid pairs. Unsupported browsers retain the frame statistics. Ordinary matches retain their existing graphics adaptation.

## Moving shadow correction

The initial per-joint optimization changed 19 pixels over 125 frames. The final implementation retains sphere coverage for the camera and a flashlight’s owner. Other shadow passes can skip a skinned part only when a single plane excludes every joint envelope. A light reassignment also changes which actor receives the original test.

| Matched 5-second replay | 0.16.4 | 0.16.6 |
| --- | ---: | ---: |
| Triangle submissions, all passes | 38,345,620 | 36,969,700 |
| Frames compared | 125 | 125 |
| Resolution | 640 × 400 | 640 × 400 |

All 125 uncompressed frames matched exactly. The scene submitted 3.6% fewer triangles. This result describes the scripted Lite sequence only. The video was rendered offline at 25 frames per second. It does not measure live frame rate.

To reproduce, use the same tools/beam-review.js script for both development servers with separate FRAMES directories, then run node tools/compare-beams.js followed by both directory paths. See the baseline, current run and comparison.

## Multiplayer

The six-seat smoke test covered remote torch direction, sprinting, a running vault, the desk bell, the telephone, a cupboard alarm, lift and generator, hiding, capture, rescue, battery transfer and disconnect. Four simulated latency levels passed up to 240 ms round trip. A separate local eight-room test ran 44 WebSocket clients and 19,290 inputs. All clients moved, rooms stayed isolated, the reconnect succeeded and each final input was acknowledged. The 95th percentile acknowledgement took 42.9 ms on loopback.

The separate sustained room exercise used one rendered Hacker and five scripted clients. The clients changed flashlight aim, toggled their lights and crouched for 90.4 seconds. The match advanced 88.6 game seconds over that interval. The full sample including the surrounding play time averaged 3.6 FPS with a 350 ms 90th percentile interval.

## Performance limits

The local Gallery test used Chromium software rendering at 640 × 400 on Lite. It recorded 224 frames in 60.55 seconds. Other verification was active on the same host. The sequential phases cannot isolate the effect of lighting.

| Phase | FPS | 90th percentile frame interval | Mean triangles |
| --- | ---: | ---: | ---: |
| Team lights | 3.1 | 350 ms | 294,189 |
| Your light | 3.2 | 367 ms | 248,808 |
| Lights off | 4.9 | 300 ms | 206,319 |

This is too slow for comfortable live play in this environment. No physical GPU or phone was attached, and the timer extension was unavailable. The supported query path has simulated unit coverage. Physical device timings, heat, real network play and human balance are still open. No pursuit speeds, capture ranges or graphics defaults changed.

The clean install and production build succeeded with the existing Three.js chunk size warning. All 243 tests passed. The targeted production browser checks cover touch rotation, the kitchen passage, Gallery cancellation and export, phone-sized report export and first-frame loading in Lite and Full.
