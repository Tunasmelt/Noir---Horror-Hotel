# NOIR 0.16.20 · Sprint and recovery

[Original hand rig study](../previews/Sprint-v01620.mp4) · [Previous review](REVIEW-v01619.md)

In Solo practice, choose Corridor, switch on the flashlight with F and hold Shift and W through a clear stretch. Reverse direction before reaching a wall to deplete stamina. Stop when winded; notice how the free arm and light settle as stamina returns. Repeat with reduced motion enabled.

The first-person arm cycle follows distance travelled. The flashlight hand moves less than the free hand. The wrist and beam share additional aiming offsets. Stamina loss increases breathing amplitude and rate, with a slower return to rest after the 30% sprint threshold. The follow-up applies the same effort envelope to third-person coats, shoulders and lamp motion. Extra motion yields as the lamp retracts near a wall. Vault, cover, capture, injury and object handling take priority. Reduced motion suppresses this layer. Server movement, stamina, battery rules, audio and camera settings are unchanged.

The original clip is a software rendering of the Detective Lite hands and flashlight against a simplified beam background (220 simulated frames at 20 Hz); it is not gameplay footage.

## Follow-up verification

- 293/293 Node tests pass and production build succeeds. Includes 19,500 third-person and 39,000 first-person finger-joint landmark samples across six roles and both graphics tiers. First-person lamp-relative landmarks were invariant to numerical precision; maximum sampled third-person aim lag was 0.00815 radians (~0.47°). These are skeletal/proxy measurements, not proof of whole-skin contact.
- Six-client room smoke and injected round-trip delay of 0/80/160/240 ms passed. 44 simulated clients across eight rooms passed isolation, rejoin, movement and acknowledgements. These are transport/simulation tests, not human play.
- Clean dependency installation and optional hotel tooling checks passed.
- Build emits the existing bundle-size warning. No new runtime dependencies or changes to game balance.

Reports are in reports/v01620/follow-up. The browser runs are recorded separately below.

## WebGL gameplay review

Chromium 158 headless with ANGLE/SwiftShader rendered the production game. Five completed browser journeys passed: general practice/camera/cast controls, Full and Lite sprint and recovery (desktop plus 393×820 reduced-motion portrait), the Lite stamina-depletion run to 0% and subsequent recovery, and the two-player room/reconnect/sprint/leave journey. The latter initially exposed a test assertion that incorrectly matched the battery percentage; it now checks both the named stamina meter and the host's authoritative received stamina value. Captures from actual game frames:

- [Full sprint](../previews/Sprint-v01620-Full-Gameplay.png)
- [Lite sprint](../previews/Sprint-v01620-Lite-Gameplay.png)
- [Winded at 0%](../previews/Sprint-v01620-Winded.png)
- [Lite portrait reduced motion](../previews/Sprint-v01620-Portrait.png)
- [Full portrait reduced motion](../previews/Sprint-v01620-Full-Portrait.png)

Software WebGL is not evidence of mobile frame rate. Whole-skin intersections, individual finger appearance on every avatar during movement, real-device comfort and real human multiplayer still need direct visual/playtesting. The full 33-test browser regression suite was not run during this follow-up.
