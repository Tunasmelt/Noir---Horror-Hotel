# 0.16.9 · Kitchen doorway pursuit

Four moments in the Kitchen replay

## What changed

The previous renderer kept a projected beam for one extra frame when the carrier cleared the Kitchen jamb but the flashlight origin remained obscured. Both quality settings now require the lamp origin and carrier to pass sight checks. The baseline confirmed an incorrect assignment. Shadow mapping already blocked much of the light, so this does not establish a visible leak through every wall.

Remote movement normally trails live door state by 85 ms. If the buffered position overlaps the live panel and the current position clears it, the client uses the current position for that frame. Aim stays buffered. This correction can cause a small position jump. Server collision, capture and movement rules are unchanged.

The previous footstep filter jumped between two settings. The client now samples five paths across the opening. Footsteps and pulse respond to partial obstruction. The chase score fades toward silence as soon as the direct path closes, even if side paths remain open. The approximation uses the existing horizontal collision map, so low furniture can also muffle sound. This is a discrete model with no simulated reflections.

## What to watch and hear

The 6.4 second video plays the same Lite scene twice. Each pass uses 80 scripted frames at 25 frames per second. A stationary observer faces the Kitchen during a blackout. The Silencer moves behind the jamb and approaches. The overlay shows the remote footstep filter cutoff and whether the renderer projects the remote lamp. The soundtrack uses fixed cue times with the game’s synthesized footsteps, pulse and chase score. It omits other ambience and uses a separate offline mix to compare the two versions. It is not a live match recording.

| Kitchen moment | Previous cutoff | New cutoff | New beam |
| --- | ---: | ---: | --- |
| Closed, frame 0 | 550 Hz | 550 Hz | Blocked |
| Open, frame 25 | 6,200 Hz | 6,200 Hz | Projected |
| Lens passes the jamb, frame 39 | 6,200 Hz | 2,885 Hz | Blocked |
| Behind the jamb, frame 40 | 550 Hz | 1,271 Hz | Blocked |
| Reappearing, frame 45 | 6,200 Hz | 2,885 Hz | Projected |
| Clear, frame 50 | 6,200 Hz | 6,200 Hz | Projected |

Lite and Full agreed on every beam assignment and filter setting. A clean Lite rerun reproduced the recorded measurements for all 80 frames. The Lite replay submitted 18,301 draw calls and 6,588,614 triangles compared with 18,317 and 6,597,439 in the previous revision. These counts exclude CPU audio work. Chromium used software graphics. Physical device performance and human listening tests remain open.

## Checks and reproduction

A clean install passed 252 unit tests. The new checks cover all four hinged doors, partial sound around an edge, flashlight obstruction and buffered player positions. The previous Lite Gallery tests passed six fixed poses and 90 moving poses. Eight loopback rooms retained isolation and reconnect behavior with 44 scripted clients. Six seats reported common lamp state after 47, 136, 210 and 272 ms in individual runs at 0, 80, 160 and 240 ms of injected round-trip delay.

In the five-seat Security run the runner reached the roof through the staff passage. In the six-seat run the shutter stopped a sprint and the Silencer intercepted at the front door. Two separate five- and six-seat pursuit runs each recorded one capture and three escapes. These are scripted outcomes. Public network behavior and human balance remain untested.

Start npm run dev, then run node tools/doorway-review.js with QUALITY=lite and QUALITY=full. Set FRAMES to distinct directories and redirect stdout to JSON. Set CHROMIUM_PATH and NOIR_URL as needed. To reproduce the baseline, point the new tool at a 0.16.8 development server. Its old behavior is expected to fail the new assertions after saving the frames. Run node tools/doorway-audio.js reports/doorway-lite-v0169.json output.pcm for stereo signed 16-bit little-endian audio at 24 kHz.

Seven targeted production browser journeys passed, covering blackout and evidence, chase and capture, the staff shutter from both sides, the Kitchen passage in both directions, an emulated phone report and delayed Lite and Full hand loading.
