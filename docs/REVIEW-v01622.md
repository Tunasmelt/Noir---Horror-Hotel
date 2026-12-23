# NOIR 0.16.22 · Turning, stopping and movement transitions

[Previous crouch and peek review](REVIEW-v01621.md)

In Solo practice choose Corridor, turn on the flashlight, then walk, sprint and change direction. Release the movement keys to settle. Repeat in Body practice, crouch-walking and looking down. In reduced motion the weight-shift effect is disabled.

## Changes

- The first-person movement layer derives a signed inertial cue from two filtered world-space travel vectors. It responds to starts, stops, strafe transitions and even direction reversals at the same scalar speed. The faster response is 30/s; the slower response is 9/s.
- Local view turning uses the shortest angular difference, smooths a bounded turn cue, and adds at most 0.024 radians (approximately 1.38 degrees) of cosmetic roll. The camera position, yaw, pitch, player speed, collision centre and authoritative interaction origin are unchanged by the new layer.
- The free arm carries more of the directional weight shift; the lamp receives smaller translation offsets which fade to zero at full wall tuck. No finger joint or prop attachment is modified.
- The lamp's angular lag integrates mean angular velocity over each frame, preserving response across render rates and across the plus/minus pi seam. Close-wall tuck suppresses the inertial lamp component. A large location jump or identity change clears inherited lag and suppresses a false switch press. Genuine switch presses remain.
- Additional motion is disabled during reduced motion, inspection, injury, vault, cover, capture, CCTV and committed interactions. The camera gait also clears residual sprint sway, bob, roll and braking at interruptions and position jumps greater than 1.8 metres. Stance height snaps on a detected cut. Existing injury, cover, vault, partner and reach poses retain priority.
- No new runtime dependencies. Simulation pace and stamina rules are untouched. The new emphasis is a view-model presentation layer, not a full new animation capture or a change to multiplayer movement.

## Verification

A clean extraction of the previous archive with the updated sources and tests overlaid completed npm ci, the production build and **304 Node tests** with no failures. Optional local hotel MCP tooling also installed and passed its 37-placement and 14-prop check.

Six new deterministic checks cover frame-rate-independent travel and angular response at 30/60/120 Hz, wrapping through pi, stopping and reversal, guarded poses, lamp tuck, and cut resets. The actual hands were exercised through 21,600 lamp-relative fingertip proxy samples across six roles, two graphics tiers and landscape/portrait shapes. Maximum sampled relative drift was 1.14e-15 metres (floating-point noise), not a whole-skin collision measurement. Existing sprint/exertion tests sampled 39,000 first-person and 19,500 observed-lamp proxy points.

Software-rendered WebGL does not prove physical-device FPS or comfort. The broader browser suite and human multiplayer sessions remain outstanding. View-motion roll is strictly cosmetic and disappears in reduced motion; the visual lamp's view-model mount and world spot source remain approximate separate-camera representations.

Six-client transport smoke passed. Injected round-trip delay of 0, 80, 160 and 240 ms passed, including torch consensus, blocked sprint, occupied landing denial, clear retry, reach, capture and stow. The 44-client/eight-room stress run checked isolation, rejoin, movement and last-input acknowledgements (p95 simulated acknowledgement 40.2 ms in this run).

## WebGL gameplay

Four selected Playwright journeys passed against the production build in headless Chromium/SwiftShader: two-player room start, reconnect, lean, sprint and leave; Full and Lite turning during sprint, stop/recover, downward crouch-walk and leave; and Lite touchscreen-emulated 393 x 820 in reduced motion. The portrait test uses Chromium touch-start/end with two contact IDs on the visible Run/Up and Low/Up buttons, verifies stamina drops in sprint, returns to 100% upon release and stays full for crouch-walk. The desktop tests assert visible view changes during turning and after stopping, stamina recovery, light retention, and canvas cleanup. These are desktop software WebGL/browser touch-emulation checks, not physical-device results.

## Gameplay previews
- [Full standing](../previews/Transitions-v01622-Full-Rest.png)
- [Full sprint turn](../previews/Transitions-v01622-Full-Turn.png)
- [Full recovered](../previews/Transitions-v01622-Full-Recovered.png)
- [Full downward crouch-walk view](../previews/Transitions-v01622-Full-Crouch.png)

- [Lite standing](../previews/Transitions-v01622-Lite-Rest.png)
- [Lite sprint turn](../previews/Transitions-v01622-Lite-Turn.png)
- [Lite recovered](../previews/Transitions-v01622-Lite-Recovered.png)
- [Lite downward crouch-walk view](../previews/Transitions-v01622-Lite-Crouch.png)

- [Reduced-motion portrait sprint with emulated touch](../previews/Transitions-v01622-Touch-Sprint.png)
- [Reduced-motion portrait crouch walk with emulated touch](../previews/Transitions-v01622-Touch-Crouch.png)

Report logs: reports/v01622. Existing Vite large-chunk advisory remains.
