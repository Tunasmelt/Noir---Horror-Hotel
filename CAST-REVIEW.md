# NOIR 0.9.2 · Character playtest review

**Suitable for a private playtest.** The hand and face changes are clearest at arm’s length. The clearest remaining problems are stiff hair silhouettes, splayed fingertips at some viewing angles, and clothing intersections in extreme poses. This is an inspection of rendered frames and automated measurements. No human player panel took part.

## 0.9.2 close view

The five exposed faces have warmer cheek, nose and ear colours that follow the eye line. Pore relief and a clear coat on eyes are Full features. The facial silhouette, hair cards and Silencer mask are retained. Hand subdivision reconstructs the edge midpoints from the endpoint tangent planes and interpolates up to four normalized skin weights. Run node tools/hands.js from the React root to regenerate both sets from public/models.

The four pad centres are now about 20–24 mm apart along the barrel, measured in torch space. The last column of reports/grip-mm.txt measures distance from the centre of the estimated pad to the barrel surface. It includes the finger's own thickness. These values do not measure a visible air gap. The desk and battery studies use the Detective. The six close-ups in previews/Cast-v092.jpg use identical studio lights.

## In-game observations

The first-person rig now rests the free hand below the frame. Reach, pinch, transfer and stow share one contact anchor. The dossier and battery use different grip widths. The palm mount and four separate finger chains follow the flashlight barrel. Three samples of the actual thumb skeleton calibrate each free hand. The six-role test measures a point inside the pad at lift, carry and stow. Skin can still intersect an edge. The hand files contain the bind pose. Grip animation runs in the game.

The corridor now uses warm pools of light against cooler shadowed walls. The gold labels remain readable in a blackout and the lamps dim. The Silencer’s white mask stays legible in the flashlight beam. Preview the lighting from the player’s eye level with Solo practice → Lighting test.

The room door waits for the hand to reach the brass lever. The record lifts and turns before disappearing. The grip looks most convincing when the player faces the object at close range. Door collision now follows the moving panel and the record counts at grip. At the edge of the interaction radius the fingers may still fall short.

The unmasked faces use additional shape keys for Alarm, Wince and Exhale. Their movement is visible in close-up and subtle across a hallway. The Silencer retains a fixed expression.

The Chase trial lets a player feel sprint buildup, cornering, the vault and landing in a short sequence. Automated runs checked both capture and escape. The palm brace and knee tuck are procedural and do not guarantee precise hand or shoe contact with each countertop. Immediate captures and rescues can precede the final pose. The trial time uses simulation seconds, so a rendering stall can make a run take longer in wall-clock time.

## What changes for a player

| Expectation | What the build does | What can still break the illusion |
| --- | --- | --- |
| Recognize a teammate in the dark | Six distinct wardrobes and body shapes. The Silencer keeps a taller silhouette and a fixed pale mask. | The two dark suits can look similar from behind. Small hardware disappears at distance. |
| Read fear or exertion up close | Five exposed faces blink, glance, track visible players within five metres and animate jaw and brow tension. | Expressions are procedural. Eyes and hair edges look angular up close. There is no dialogue lip sync. |
| See natural skin and hair | Full uses microtexture for skin, directional grain, coverage and a soft sheen for hair. | The original texture resolution and card-based hair remain visible. Lite omits the extra surface maps. |
| Feel weight on the floor | World-space stance locks and revised step distances reduce sliding. | Abrupt turns, hard stops, uneven ground and network corrections can still break contact. The system assumes the hotel's flat floors. |
| Touch an object | The server identifies interaction points. Arms bend with fixed bone lengths. Each role has its own weighted first-person hand mesh, both wrists and 30 finger joints. | Action range exceeds arm length. Distant interactions reach partway. Fingers may intersect the barrel. There is no per-finger collision solver. |
| See a garment move | The coat, fabric near the waist, bags, keys, camera and longer hair react to motion and settle. | Limited spring movement ignores cloth collisions. Straps may clip. |
| Play on a phone | Lite halves texture dimensions, reduces triangles and uses a smaller shadow map. The lobby can override the automatic choice. | Physical phone frame rates, battery use and thermal performance are unmeasured. Gallery loads the entire selected tier. |

## Contact study

The straight-line comparison uses the same clip, step length and root motion on both rigs. Only the second rig has active locks. Each clip runs for four cycles at 120 samples per cycle. In the last cycle the check sums horizontal ankle travel between adjacent samples where the control ankle remains within 117 mm of the floor in model scale. This is a proxy for planted-foot drift.

Across all six roles and three gaits, summed travel dropped from about 7.28 m to 1.70 m, a reduction of roughly 77%. Every combination improved. The weakest result was the Medic sprint, with about half the travel remaining. These totals combine many steps and both ankles. They do not describe the error on a single step or a live chase. See reports/ankle-drift.txt and tools/contact-report.js.

The separate sole-height check samples 36 poses per clip on the raw full rigs. See reports/sole-contact.txt. The 18 game GLBs passed validation with no errors or warnings. The full and Lite rigs each retain 55 weighted bones and six embedded clips. The hand files retain the hierarchy and use a subset of its weights.

## Model budget

| Role | Full triangles | Lite triangles | Hand triangles |
| --- | ---: | ---: | ---: |
| Detective | 37,742 | 19,282 | 6,792 |
| Journalist | 35,278 | 20,238 | 6,712 |
| Hacker | 34,558 | 18,378 | 6,792 |
| Medic | 34,332 | 19,542 | 6,712 |
| Insider | 45,822 | 22,290 | 6,792 |
| Silencer | 31,556 | 14,535 | 6,632 |
| Total | 219,288 | 114,265 | 40,432 |

Full cast files total 21.78 MB. Lite totals 10.58 MB. Each first-person model adds 0.23–0.60 MB. Ordinary solo play requests a hand file. Lighting test and Chase trial also request the Silencer model. Multiplayer requests occupied remote roles.

## Next playtest

On a phone and a desktop, identify the Silencer and teammates without labels during a blackout. Turn sharply mid-sprint, crouch near a door, collect a record and perform a rescue. Record role recognition, sliding, clipping and frame times during a six-player chase. Compare the same route in Full and Lite.
