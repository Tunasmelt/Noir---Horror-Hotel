# NOIR 0.16.7 · Multiplayer flashlight review

Before and after in the Gallery

## What changed

In the Gallery blackout, the nearer teammate pointed at the side wall and took the only Lite projection. The new selection considers distance, aim, reach, lamp strength and clear sight to a point six metres along the view. It has no information about who is in the beam. Turning away or walking out of the cone can still leave the Silencer in darkness. No global brightness, speed, capture or battery rules changed.

The renderer checks each eligible lamp once before assigning projections. Full retains up to five. A local keyboard or touch toggle previews on the next online render even before the 40 ms input cycle completes. The HUD reads the same predicted state. The server still controls charge. On receipt of a remote switch-on the client uses the first active aim instead of playing back the previous unlit turn. Walking retains the 85 ms interpolation buffer.

## Gallery comparison

Four scripted actors, 768 × 432, fixed camera and seed, reduced motion, Chromium software WebGL. The local flashlight was off. The side-wall lamp was seat 4. The corridor lamp was seat 2.

| Lite blackout | 0.16.6 | 0.16.7 |
| --- | ---: | ---: |
| Projected seat | 4 | 2 |
| Draw calls | 579 | 593 |
| Submitted triangles | 194,456 | 214,340 |
| Mean grayscale in central coat sample, 0–255 | 5.18 | 20.23 |

The sample covers pixels x 373–396 and y 190–257 of each uncompressed blackout frame, converted to grayscale with Pillow. It measures image brightness only. More geometry falls inside the chosen shadow pass in this case. The side-wall-only and all-off frames matched the baseline pixel for pixel. Full retained both beams until one switched off. With the Silencer closer to the viewer and outside the cone the center remained dark. Human recognition time remains unknown.

Run npm run dev and use node tools/pursuit-review.js twice with QUALITY=lite and QUALITY=full. Set FRAMES to separate output folders and CHROMIUM_PATH if needed. To capture the previous revision use the current tool with NOIR_URL pointing to the older development server. Its old owner sequence is expected to fail the new assertion after saving the captures.

## Multiplayer checks

A clean extraction passed 246 unit tests. A browser host and five scripted WebSocket clients started a room. Eight simultaneous loopback rooms with 44 scripted clients retained isolation, movement, reconnection and final input acknowledgements. Six clients agreed on flashlight state after 45, 134, 208 and 298 ms at injected round trips of 0, 80, 160 and 240 ms respectively. These are single transport runs, separate from display latency.

A five-seat west route and a six-seat east route each delivered a courtyard capture and three escapes. All 16 route simulations reached three escapes. The 320-pixel Lite wall comparison found zero changed pixels across 48 views. The hotel inventory check verified 37 placements and 14 props.

Real phone and desktop GPU timing, public network behavior and human pursuit balance remain open. The next check is a moving crossing with the same two beams and the same players alternating graphics modes. Compare missed sightings, unwanted beam switches and frame intervals before changing lighting or pursuit rules.

## Reproducibility

Seven targeted production browser journeys passed, including a two-tab reconnect, aim and flashlight toggle, capture and vault practice, touch controls, kitchen traversal, a simulated phone report and delayed hand loading in both modes. The two graphics modes also passed the WebGL submission counter checks. The timing logs include concurrent software rendering and should not be used to forecast hardware performance.

The six Lite and six Full captures from a clean extraction matched the corresponding development PNGs byte for byte. The original captures are in reports/pursuit-v0167. Folder b contains the previous Lite revision, a contains the new Lite revision and f contains the new Full revision.
