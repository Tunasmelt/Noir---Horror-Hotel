# NOIR 0.16.27 · Interaction clearance

## Player problem

Local first-person hands and items use a separate depth pass. A stale or oblique reach can otherwise draw across a solid door or worktop, and a large carried dossier can occupy the near side of a tight partition.

## Changes

- An analytic 3D segment check uses shared wall footprints, the current oriented door leaf, the staff shutter's actual slat travel, and selected known worktop/shelf heights. It reads the rendered camera position after crouch and lean. The last 40 mm permit terminal surface contact; a whole target support is never ignored. An obscured target does not drive the free-hand reach. A blocked first award does not resurrect its previous projected anchor.
- A confirmed item that has begun lifting fits a conservative near-view proxy by shrinking depth and scale together, preserving the image centre and size. The wrist is solved again from the fitted grip. At the exact award the original screen projection remains unchanged. In a severe near-plane cut an unsafe visual copy may be omitted; inventory is still authoritative.
- A free wrist and the mounted flashlight test their own local proxy samples. Collision folds the wrist immediately toward a lower near-eye pose; clear-space recovery is damped, while reduced motion restores immediately. If no sampled fold fits, stow below the frustum. The world beam mount tests its own short segment. Existing sprint, camera peeking, remote lighting and battery drain are unchanged. Vault, hiding, assist, cover-search, prone and crawl contact solvers are exempt.
- All changes are private visual presentation. No geometry/GLB, action, movement, inventory, networking, timer or audio changes.

## Deterministic checks

Six focused tests passed: 387 reach samples across 19 authored standing practice locations, both sides and four intermediate leaf angles, open/partial/full shutter gaps, crouched and oblique worktop rays, terminal contact vs behind-surface targets, an obscured award, eight fitted item samples across both screen shapes and two FOVs (minimum fitted scale 0.4326), exact unmodified first-award projection and pad re-solve, free wrist/lamp proxy recovery at 30/60/120 Hz and reduced motion. All tests leave the shared state untouched. The existing grip, handling, pickup continuity and posture checks passed as well.

## Limitations

The authored box subset is not the complete hotel mesh; walls use conservative footprints even where decoration or windows differ, and hands/cuffs use only sample points. This does not prove triangle-level non-penetration or anatomically exact arm retraction. The separate depth pass remains. Other scenery, extreme camera cuts and close support fingers may still clip. An exceptionally tight carry may shrink the held-item proxy, reposition the wrist, or omit the local copy while the award remains intact. Physical-device and human multiplayer playtests remain outstanding.

## Build and multiplayer

Clean extraction of 0.16.26 plus the revised source: npm ci, production build, all **331 Node tests**, and the optional hotel MCP verifier (37 placements, 14 props) passed. The existing Vite chunk-size advisory remains. The full six-client room smoke test passed. The five- and six-seat lever journey matched 34 door samples per size with 40/120 ms observer delay and ±12 ms jitter; one operator, occupied-close rejection, crossings, blocked-leaf pause and clear close passed. Contested pickup tests in both sizes matched 20 award samples each with the same delay/jitter and exactly one owner. These are simulated loopback clients, not physical-network or human sessions.

## Production browser verification

Two selected Playwright journeys passed against the clean production build. Lite portrait touch emulation rang the desk bell while muted, rotated the viewport and returned to the lobby (1.8 minutes). Full desktop held an awarded dossier, turned it, released it and retained exactly one award (54.4 seconds). Both used the supplemental software-rendering profile with extended expectations; the Full viewport was 480×320 and the portrait journey used 393×820 then 820×393. The whole Playwright suite was not rerun. These are not physical-device performance measurements.

## Rendered review

[Full landscape](../previews/Clearance-v01627-Full.png) · [Lite portrait](../previews/Clearance-v01627-Lite.png). Each sheet shows the actual hotel and hand meshes at six selected poses: reception bell over the counter, crouched dossier reach, normal lever contact, a deliberately stale lever gesture viewed from the blocked side, retracted lamp at the closed door, and held battery near its shelf. The battery tile was rerendered with matched simulation/presentation steps to show the hold rather than the completed stow. The blocked-door pose is an injected presentation test, not a server-accepted through-door interaction. These are staged stills and do not establish whole-skin clearance or real-device frame rate.
