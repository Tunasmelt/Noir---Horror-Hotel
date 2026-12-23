# NOIR · The Hollow Hotel · 0.16.30

**Private playtest build.** This review covers the packaged Node server, browser controls and local assets. The game still needs physical hardware and live group testing before a 1.0 decision.

## What changed

- A reduced-motion observer could see an empty hand during a successful pickup. The shared mesh now follows the collecting actor through the brief transfer. The extended reading pose remains private. Remote actors are filtered by player ID so a predicted copy cannot render as a second local player.
- The original mixer offered one switch. The new panel controls five independent audio groups and master level, mono playback, compression, eleven keyboard bindings, look settings, reduced motion, frame diagnostics and resolution. The settings panel releases movement inputs. See [controls and limitations](SETTINGS.md).
- Three local WAVs cover the desk bell, dossier and rain. They use the original distance, panning, room and event logic. The light switch has a separate mechanical click. The original synthesized cues remain available during loading or decoding failure.
- The server encodes the shared simulation snapshot once per tick per room. Each socket still receives its own acknowledgement, ID, host flag and reconnect token. In the six-seat encoding microbenchmark, 1,000 ticks took about 22 ms with shared encoding versus 49 ms with repeated encoding. This measures serialization only. The assembled payload is still sent to every seat.
- Both quality tiers now support a resolution ceiling and adaptive scaling. Two sustained windows with a median frame time of at least 160 ms now lower the scene to 60% per dimension. Standard recovery is gradual. Fixed benchmark scenes keep their selected resolution.

## Walkthrough evidence

See reports/v01630. Tests and rendered comparisons span this development pass. The final clean build was checked again after the adaptive threshold change.

| Check | Result |
| --- | --- |
| Node tests | 343 passed in a clean install. Includes input, mixer, WAV, interrupted interaction, collisions, reach, pose, animation, scoring and network tests. |
| Browser journeys | Fourteen distinct checks passed across the walkthrough, settings and inspection/startup groups. The two-browser scenario covered disconnect and resume, guest stance, movement, light, stamina and explicit departure. Other checks included the kitchen passage, touch and rotation, crouching, capture and rescue, failed rig recovery, both inspection items and local audio decoding. |
| Hotel routes | Sixteen deterministic runs combined five or six seats, arcade or suite, pursuit on or off and either gate. Three investigators escaped in each scripted run. Real WebSocket routes also completed with both group sizes, including a capture under pursuit. These runs cannot establish human win rates. |
| Backend | The revised server handled 44 scripted clients in eight rooms for about 18 seconds. Room isolation, movement, rejoin and final acknowledgements passed. Median input acknowledgement was 25.8 ms, p95 was 43.4 ms. Separate injected-delay exercises passed at 0, 80, 160 and 240 ms round trips. |
| Models | Six exported roles each had 55 weighted joints. The rig review found eight clips per role and a fixed Silencer mask. The raw sprint clips dipped about 3 mm below the reference plane at their lowest samples. Runtime foot tests include floor corrections. Bone and proxy checks do not rule out cuff, fabric or skin intersections. |
| Observer rendering | Replayed record and battery transfers under reduced motion, wardrobe and bed searches, capture and rescue, door use and both counter vaults. The vault replay was rerun after a development reload interrupted the first attempt. Frame data lives beside the test logs. |
| Inventory | 5,620 meshes, 37 placements and 14 prop exports verified by the project inventory tool. |

## Open checks

1. **Frame pacing and loading.** Test on a physical Android phone and a hardware-accelerated desktop. Run both quality levels with all six roles and all lights on. Check startup, steady play and a long chase separately. The build still warns about the large Three.js chunk.
2. **Group play.** Measure pursuit balance, room recovery and lag on a real network. This is a private local host package. No internet service was deployed or tested.
3. **Visual contact and sound.** Ask players to inspect sleeve and fingertip contact during crouched and oblique interactions. Audition the mixer on phone speakers and headphones. Stereo direction is intentionally lost in mono.
4. **Further controls.** Touch layout editing, gamepad support, output device selection and independent shadow tuning are still absent. The full historical browser suite and Windows launcher were not run.

[Group session checklist](PLAYTEST.md) · [Player settings](SETTINGS.md) · [Audio provenance](AUDIO-ORIGIN.json)

## Performance result · attention required

The final production Lite run used a phone viewport in Chromium with software WebGL. No other graphics walkthrough was running. The capture covered 69 frames in 12.33 seconds. Average throughput was **5.6 FPS**. The 90th-percentile frame interval was **267 ms** and 63 frames exceeded 50 ms. This environment is too slow for smooth play. GPU timer data was unavailable. The earlier run averaged 4.1 FPS with competing rendering jobs and a different scaling policy. Those runs do not isolate the benefit of any single change.

| Area | Frames | FPS | p90 frame time |
| --- | ---: | ---: | ---: |
| Reception | 19 | 2.9 | 317 ms |
| Kitchen | 9 | 6.1 | 533 ms |
| Basement | 8 | 6.6 | 583 ms |
| Rooftop | 8 | 11.7 | 250 ms |
| Courtyard | 25 | 10.2 | 133 ms |

These are short route samples including transitions. Reception submitted 200 draw calls and 73,312 triangles per sampled frame. Prioritize a hardware profile there, separating first use from repeat visits. Check material changes, lamp cost and overdraw before reducing model detail. The final lobby and performance tests passed their functional assertions, including rotating the viewport and exporting these measurements. The final play archive was extracted and served successfully, including a health check, byte comparisons of all three audio responses and a six-client socket run.
