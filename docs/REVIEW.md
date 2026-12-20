# NOIR 0.16.20 · Sprint and recovery

[Hand rig study](../previews/Sprint-v01620.mp4) · [Previous review](REVIEW-v01619.md)

In Solo practice switch on the flashlight with F. Hold Shift and W through a clear stretch. Turn to avoid obstacles. When the stamina meter empties, release movement and watch the light settle. Repeat with reduced motion enabled. Compare stopping early with running to exhaustion.

The arm cycle follows distance travelled. The flashlight hand moves less than the free hand. The wrist and beam use the same additional aiming offsets. Stamina loss increases breathing amplitude and rate, with a slower return to rest after the 30% sprint threshold. Vault, cover, capture, injury and object handling take priority. Reduced motion suppresses this layer. Server movement, stamina, battery rules, audio and camera settings are unchanged.

The clip is a software rendering of the Detective Lite hands and flashlight against a simplified beam background. It uses 220 simulated frames at 20 Hz. It does not show gameplay or measure browser frame rate.

The build and 290 unit tests passed using the installed dependencies from 0.16.19. Tests include arm response at 30, 60 and 120 Hz, interruption, reduced motion, exhaustion and player changes. Six local clients synchronized, simulated latency passed through 240 ms round trip, and 44 simulated clients passed across eight rooms. See reports/v01620. Chromium was unavailable and WebKit could not start a display. Browser rendering, grip clipping, real-device comfort and human play remain unverified.
