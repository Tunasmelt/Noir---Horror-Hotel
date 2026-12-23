# NOIR 0.16.24 · Footstep Foley and surface synchronization

[Previous first-person footing review](REVIEW-v01623.md)

Select Solo practice. Listen while walking the Gallery runner, kitchen tiles and roof walkway; cross the runner edge, alternate between walking and sprinting, crouch, and finish a vault at Reception. The sound toggle stays available in both graphics tiers. Reduced motion keeps the audio cues; muting does not change movement or stamina.

## Changes

- Per-player footstep cursors consume integer crossings of the same stride phase used by the animation mixer. The crossing position and wrapped travel heading are interpolated before selecting the acoustic finish; adjacent heels can land on different materials even when a rendered frame has already moved past the edge. Local sound pans gently toward each side relative to view yaw. Remote sound retains current body-position aperture, distance attenuation, 15 m range and level gates.
- A per-player high-water mark prevents repeated packets and short prediction rewinds from replaying a step or landing. Hidden, cover, CCTV, caught, out and mid-vault states consume crossings without a step. Practice jumps, changed role/level, large location cuts, reconnects and visibility changes reset the cursor. A fresh landing uses the existing landing sequence and impact window and takes priority over an ordinary step. After a dropped frame the latest crossing is used only within 0.42 stride phase and a 1.5-stride advance; otherwise it is deliberately omitted rather than creating a burst of stale footsteps. No shared simulation, pursuit, movement, floor-map or networking files changed.
- Five original procedural shoe profiles (carpet, wood, tile, stone and metal) have independent soft transients, heel/body resonance, delayed toe/tread and texture. Each has three normal variants and two longer landing variants, precomputed once per AudioContext. No new asset downloads. Variant selection and small playback-rate offsets are deterministic; the existing master gain and remote occlusion remain. The flashlight switch retains its existing trigger and short metal cue, now using the revised metal texture.
- Breath intensity derives from sprint boost and stamina debt with gradual attack and release, rather than jumping to full effort as soon as sprint starts. Winded recovery remains audible, cover softens it, camera/capture suppresses it. Chase score, directional pulse and shared noise events retain their existing rules.

## Deterministic verification

Seven additional checks cover rug-boundary sampling, rewinds, missed cues, reset, hidden/cover/vault guards, landing sequence, frame-rate-independent shared movement at 30/60/120 Hz, buffered remote footsteps, door and level/range attenuation, breathing and sample quality. All 25 generated samples are deterministic, distinct and finite; unfiltered single-sample peak range 0.285–0.687, with zero first sample and near-zero last sample. Existing movement/collision, foot-rig, chase, acoustics, room and interaction tests are retained.

## Offline stereo audition

[Listen to the 24-second WAV](../previews/Footsteps-v01624.wav). The review tool drives the real shared movement and uses the same WebAudio one-shot graph with the game master gain, and a separately automated breath loop. It is a synthetic audio-only review rather than a recording of a physical speaker or a live rendered gameplay session. It produced 55 sound cues including one vault landing, covering all five finishes. 24 kHz stereo 16-bit PCM; rendered peak 0.1504 and RMS 0.00834, no clipped samples. The review deliberately keeps the quiet in-game mix level.

| Time | Section | Cues |
| --- | --- | ---: |
| 0.25–2.50 s | Carpet walk | 9 |
| 2.90–4.80 s | Wood walk | 8 |
| 5.20–6.85 s | Kitchen tile | 7 |
| 7.25–9.45 s | Roof stone | 9 |
| 9.85–11.50 s | Metal walkway | 7 |
| 11.90–14.10 s | Crouch carpet | 5 |
| 14.50–19.80 s | Sprint and recovery | 9 |
| 20.20–21.35 s | Reception vault landing | 1 |

This is stride-phase alignment, not a physical shoe-contact microphone system: sideways, backwards, blended, limp and crawling contact can be approximate, and the floor map does not contain every seam. The synthetic Foley is stylized rather than recorded footwear. The newly adjusted breath is effort-aligned, not sample-locked to visible chest motion. Audible comfort, relative loudness and spatial localization need listening tests on headphones and physical devices.

## Clean build and multiplayer regression

The updated sources were overlaid on a clean extraction of 0.16.23. npm ci, production build and all **316 Node tests** passed. The optional hotel MCP installation and verification passed for 37 placements and 14 props. The existing Vite large-chunk advisory remains. No character models or world meshes changed, so editable exports were not regenerated.

The six-client room smoke verified synchronized torch, aim, sprint trail, vault impact, reception bell, receiver, kitchen panel, timer, lift, generator, roles, stamina and disconnects. Injected RTT 0/80/160/240 ms passed with shared torch consensus, blocked sprint, denied occupied landing and clear retry, reach, capture and stow. Eight isolated rooms and 44 simulated clients exchanged 19,338 inputs over 17.97 seconds; all clients moved, rejoined and acknowledged their final input. The simulated input-to-acknowledgement p95 was 40.9 ms. These are loopback tests with injected delay, not measured physical network or human multiplayer performance.

## Production browser checks

The selected two-player invitation, start, reconnect, lean, sprint and leave journey initially timed out after 45 seconds during hand/asset preparation while other checks were running. It passed on retry (49.2 seconds total) with the same assertions. The initial failure remains in the reports. This is software-rendered Chromium, not a physical-device performance measurement.

The Lite audio journey passed in 49.0 seconds. It observes native one-shot source starts and their actual connected filter, gain and stereo pan nodes, with no production test hooks. Real keyboard input caused carpet, kitchen tile and roof metal cues; alternating pans, cutoff, rate and gain were checked. Muted sprint still depleted stamina with no new source starts. Unmute and a Reception vault produced one wood landing cue; portrait reduced-motion sprint played the carpet cues. Captures and native-source event records are in previews/ and reports/v01624/. It is a keyboard-driven portrait test, not a physical touchscreen test.

Full graphics also triggered the carpet, tile and metal cues, passed the muted sprint and reached the first landing-source assertion. Its first 150-second run exceeded the total test budget while waiting for post-vault stamina to reach 100% (it was still 78%, the immediate post-impact value). The captured material frames are retained. The retry uses a 240-second budget and omits screenshots, retaining the same assertions.

## Captured material views

- [Full gallery runner](../previews/Audio-v01624-Full-Carpet.png) · [Full kitchen tile](../previews/Audio-v01624-Full-Tile.png) · [Full rooftop walkway](../previews/Audio-v01624-Full-Metal.png)
- [Lite gallery runner](../previews/Audio-v01624-Lite-Carpet.png) · [Lite kitchen tile](../previews/Audio-v01624-Lite-Tile.png) · [Lite rooftop walkway](../previews/Audio-v01624-Lite-Metal.png)
- [Lite post-vault](../previews/Audio-v01624-Lite-Landing.png) · [Portrait reduced-motion sprint](../previews/Audio-v01624-Lite-Portrait.png)

Full browser-suite coverage, physical listening/device performance and human multiplayer remain outstanding.

**Full retry result:** passed in 2.0 minutes using the extended test budget. It completed the three material cue checks, mute/unmute, sprint stamina recovery, one wood landing cue and post-vault recovery with no repeated impact, canvas cleanup and no page errors. Together with Lite and the two-player retry, all three selected journeys passed; two initial attempts timed out. No screenshot was recorded during the final Full retry.
