# NOIR 0.16.31 · Private playtest

The Node host is suitable for a private local trial. Physical GPU, phone thermals, real controllers and human balance still need testing. Use [the group procedure](PLAYTEST.md) and open [the offline round log](Session.html). No internet service receives test feedback. The game is first-person. Other players see animated third-person models. There is no chase-camera mode.

## Rendering comparison

Matched Lite scenes used a fixed 640 × 400 drawing buffer, reduced motion, no other players and a switched-off flashlight beam. tools/room-cost.js runs against the development server. Each location gets four warmup draws and eight timed draws with a blocking pixel read. Milliseconds include synchronization on software Chromium. This small sample compares work and wall time. It cannot predict hardware FPS.

| View | Calls before → after | Triangles before → after | Median ms before → after |
| --- | ---: | ---: | ---: |
| Reception | 361 → 315 | 96,200 → 71,228 | 391.1 → 333.9 |
| Kitchen | 231 → 187 | 55,334 → 32,798 | 272.9 → 204.5 |
| Basement | 208 → 165 | 50,064 → 32,312 | 239.7 → 162.1 |
| Rooftop | 90 → 52 | 39,006 → 25,986 | 186.8 → 148.3 |
| Courtyard | 133 → 94 | 58,930 → 33,506 | 261.3 → 175.1 |
| Reception on return | 361 → 315 | 96,200 → 71,228 | 449.5 → 386.2 |

See [before](../reports/v01631/before/cost.json) and [after](../reports/v01631/after/cost.json). Corresponding PNGs use zero-based route order. Reception remains expensive. On a physical GPU compare the same route with a moving light and other players present. Profile before further mesh reductions. The production build still warns about the size of the Three.js chunk.

Lite shares solid materials across instances, uses fewer segments on small round details and compacts fixed batches to the camera view. Window frames and shadow casters retain separate treatment. Turning back restores the original colours and transforms. The lamp combines fixed fittings while keeping the switch and luminous parts independent. Both arms use a camera-relative elbow limit. The clearance check includes the cuff and torch. The selected inspection and clothing stills cover a sample of poses. Clothing intersections at extreme angles and between animation samples remain possible.

## Functional checks

- A clean offline install, production build and 347 Node tests passed. The inventory check counted 5,620 meshes and confirmed 37 placements and 14 props. The server tick target remains 25 Hz.
- Six WebSocket clients joined the extracted portable build. The extended sequence covered shared light and aim, sprint, vault, bell, phone, door, alarm, lift, generator, hiding, capture, rescue, evidence, battery and disconnect. The three served WAV files matched the bundled copies.
- Sixteen deterministic route cases ran. Independent socket routes reached transmission and three escapes in 53.2 and 59.8 simulation seconds for five and six seats. Scripted pursuit took 67.6 and 74.2 seconds. These are rehearsed paths with synthetic opposition.
- The injected latency suite passed at 0, 80, 160 and 240 ms round trip. Six seats agreed on the torch within 278 ms on the highest setting. The checks include occupied landing denial, retry and capture.
- In 18 seconds with eight rooms and 44 loopback clients the 95th percentile acknowledgement took 42.5 ms. In a separate 61-second run alongside rendering checks it took 48.8 ms with a worst case of 1,500.1 ms. One unaffected room averaged 23.82 Hz. No cross-room state, lost final inputs or failed rejoins were detected. Investigate long stalls in isolation before claiming production capacity.
- The local group log was tested with a completed and interrupted round, JSON download and undo. It loses data on reload. Save before closing.

## Evidence

[Release measurements](../reports/v01631) include the scripted routes, transport checks, body comparison, wall and hand studies. See [the previous review](REVIEW-v01630.md) for audio production and protocol details. The original ElevenLabs cues are retained in this build. [Player settings](SETTINGS.md) lists adjustment ranges and current limits.

## Perspective and visibility

The Full and Lite wall tests compared 48 positions each at 320 and 640 pixels wide, for 192 comparisons with zero RGB differences when wall screening was toggled. This tests screening equivalence within each build configuration. Lite detail can differ from Full. The camera-return test independently checks instance transforms and colours.

The controlled third-person recordings used the game's buffered actor snapshots. There are 68 vault frames, 60 capture and rescue frames, 58 pickup frames, 130 concealment and search frames and 48 doorway frames. The external silent video plays 40 ms simulation steps at half speed. Use these sequences to inspect posture and timing. Live latency is covered separately by the WebSocket and reconnect checks.

The two-browser test passed with default settings and with both seats set to Lite. It interrupts the guest connection, checks the seat and role after rejoining, and compares turning, crouching, leaning, flashlight and sprinting with the observer's room data. The extracted portable build also passed the code-based phone join, controller simulation, desktop kitchen passage and settings tests.

## Six-player lighting cost

The WebGL submission checks completed in both modes at 640 × 400. Looking ahead with six flashlights enabled, Full submitted 916 calls and 849,576 triangles including 380,338 shadow triangles. Lite used 594 calls and 233,557 triangles including 59,351 shadow triangles. With only the local flashlight enabled, Full fell to 644,738 triangles. The scene counters matched instrumented WebGL calls. See [Full](../reports/v01631/cost-full.json) and [Lite](../reports/v01631/cost-lite.json). Use Lite first for group trials. Measure shadow cost with several actors facing the player before raising the graphics preset.

## Isolated repeats

With the rendering jobs closed, the 44-client repeat ran 61.02 seconds. The control room averaged 24.73 Hz. Input acknowledgements took 35.6 ms at the median, 43.9 ms at the 95th percentile and 994.8 ms in the worst sample. Compare [isolated](../reports/v01631/isolated-soak.json) and [concurrent](../reports/v01631/soak.json) runs. Both used loopback sockets.

The five-location phone viewport test averaged 5.1 FPS alongside another graphics test. When repeated alone it averaged 6 FPS across 67 frames with a 90th percentile frame interval of 267 ms. The profile includes transitions, initial stalls and rotation. Software rendering is slow. The fixed-resolution measurements above give a more consistent comparison of the geometry changes. A physical Android and desktop run remains necessary.

[Browser checks](../reports/v01631/test-summary.txt) used selected cases, including repeat runs across configurations. The software renderer does not measure physical input latency, battery drain or audio output quality.

### Correction for disconnects

The original measurement retained the disconnected seat's outstanding input timestamps across the scripted 900 ms pause. The earlier maximum acknowledgement values therefore include possible interruption time. They cannot establish the worst latency of continuous play. The revised stress test discards those timestamps upon reconnect and reports their ages separately. An age in pendingAtRejoinMs is not an acknowledgement.

In the corrected [61-second repeat](../reports/v01631/active-soak.json), all 44 seats moved, rejoined where required and had their final inputs acknowledged. Active input acknowledgements across 63,584 samples took 28.3 ms at the median, 43 ms at the 95th percentile, 56.8 ms at the 99th percentile and 134 ms at maximum. The control room averaged 24.49 Hz. This is the preferred local backend measurement. Real Wi-Fi and WAN conditions can differ.
