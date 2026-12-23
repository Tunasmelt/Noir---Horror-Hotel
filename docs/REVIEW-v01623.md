# NOIR 0.16.23 · First-person footing and ground contact

[Previous movement transitions review](REVIEW-v01622.md)

## Changes

In Solo practice choose Body practice, turn the light on, and look down while walking, sprinting, crouching, side-stepping and turning. Look away and return to the body view during a stance change.

- The private first-person rig now samples the skinned soles of the role's actual shoes. A representative low skin landmark is held in world XZ during contact and released smoothly on toe-off. Directional support samples cover heel and toe roll.
- Floor height follows the major visible rugs, runners, tiles and raised roof walkway, independently of the coarser acoustic material map. The existing two-link leg IK preserves each animated knee bend and foot orientation while adjusting the ankle toward the contact position.
- Horizontal correction is limited to 18 cm and abandoned if a short swept segment intersects a shared solid. At the reach limit, the contact target is allowed to slide. Vertical correction preserves flying sprint poses; local shoe shadows use measured sole lift and floor height.
- Re-entering the cropped body view, changing identity or making a discontinuous move clears stale mixer transforms, turn state and contact anchors. Reduced motion keeps contact-height correction but skips persistent horizontal anchoring. Vaults, committed actions, hiding, CCTV, capture and injured crawling retain their authored poses.
- No models, shared gameplay rules, capsule dimensions, sound events, server authority or third-person contact solver changed. No new runtime dependencies.

## Deterministic rig checks

Five additional Node tests check the floor-layer profile, actual shoe vertices, bounded stance anchoring and cuts, fresh-pose equivalence after re-entry, turning and strafe crossings. The tests sample both shoes across the six roles in Full and Lite. In 10,368 lowest-vertex scans across idle, walk, sprint, crouch, sneak and limp poses, the minimum measured gap above the modeled surface was 1.57 mm, maximum swing height was 474 mm and maximum sparse-versus-full gap error was 6.47 mm. Another 3,840 shoe scans across turns, side steps, raised-floor edges and reduced/re-entry paths reached a minimum gap of -2.48 mm. All tested player positions remained unchanged by the visual solver.

These are sampled skinned vertex heights, not continuous shoe-to-world collision or a guarantee of zero sliding. The floor profile approximates large layers and the top envelope of the roof crossbars, not every tiny seam or piece of furniture. Contact can yield at the IK reach limit. Physical-device comfort and live human multiplayer remain unverified.

## Clean extraction and regressions

A clean extraction of 0.16.22 with the updated sources and tests overlaid completed npm ci, the production build and **309 Node tests with zero failures**. The optional hotel MCP verified 37 placements and 14 props. Six editable character exports were rebuilt and passed the eight-clip, quarter-turn and hair/mask presence checks; these reproducible artist exports are not required to play and are not included in this release. The public game models are unchanged. The existing Vite large-chunk advisory remains.

Six connected sockets completed the room smoke checks, and the latency suite passed with injected RTT at 0, 80, 160 and 240 ms, including torch consensus, blocked sprint, occupied landing denial, clear retry, reach, capture and stow.

The 44-client stress test spanned eight isolated rooms over 17.98 seconds and 19,421 inputs. It verified rejoining, all players moving, all final acknowledgements, and unaffected-room update rate of 24.75 Hz. Simulated input-to-ack p95 was 42.7 ms. This is not a physical network benchmark.

## WebGL gameplay

Three selected Playwright journeys passed in production Chromium/SwiftShader: a two-player invitation, start, reconnect, movement and leave; the Full and Lite downward body practice (standing, sprint, stamina recovery, crouch, look away, turn, body re-entry and leave). The Lite journey also resized to 393 × 820 in reduced-motion mode with keyboard controls. It is a portrait browser check, not a physical touch-device test. Nine frames were visually inspected. Shoes remain visible in the standing and returning views; knees obscure them at deep flexion. The Full sprint capture shows a rough edge in the cropped clothing at the waist, which remains a separate skin/crop refinement. The complete browser suite, physical-device performance and human playtesting have not been completed.

## Gameplay previews

- [Full standing](../previews/Footing-v01623-Full-Standing.png) · [Full sprint](../previews/Footing-v01623-Full-Sprint.png) · [Full crouch](../previews/Footing-v01623-Full-Crouch.png) · [Full re-entry](../previews/Footing-v01623-Full-Reentry.png)
- [Lite standing](../previews/Footing-v01623-Lite-Standing.png) · [Lite sprint](../previews/Footing-v01623-Lite-Sprint.png) · [Lite crouch](../previews/Footing-v01623-Lite-Crouch.png) · [Lite re-entry](../previews/Footing-v01623-Lite-Reentry.png)
- [Portrait reduced-motion crouch](../previews/Footing-v01623-Portrait-Reduced.png)

Raw verification reports: reports/v01623. The next proposed pass is to synchronize first-person footstep and landing audio with the gait and material transitions without changing server noise rules.
