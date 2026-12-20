# NOIR 0.9.8 · Multiplayer encounters

Open the gameplay sheet. The first two rows compare first-person hands with a witness standing to the side. The last three show wardrobe entry, movement under the bed and two investigators passing in the gallery. The [0.9.7 review](REVIEW-v097.md) records the earlier lamp and service work.

## Changes visible to a player

| Situation | Expected behavior | What was checked |
| --- | --- | --- |
| Capture and rescue | Both hands reach. The target drops or rises on contact. A turn, lost sight or retreat can break an attempt. | Isolated practice, competing rescuers, door obstruction, interruption, six-client capture and release. |
| Wardrobe or bed | The investigator turns and enters, stays hidden and emerges on exit. The torch goes out. | Both directions at all four spots, a search during entry, engine views from inside and outside. |
| Bed entry | The torso lowers before the slide. Hands and knees stay above the rug. | Nine joint centres sampled at 101 points for each investigator in Full and Lite. An early version put the wrists below the carpet. The updated solver passed the height checks. |
| Crossing another player | Direct contact stops travel. Approaching off centre lets players pass. | Opposing walkers, direct sprint, retreat, local prediction, a captive blocking the lane and occupied lift exits. |
| Delayed inputs | Only the server commits a capture. The buffered reach must not rewind on contact. | Four local six-client runs with 0, 80, 160 and 240 ms added round-trip delay. Each nonzero case included up to 12 ms jitter per direction. |

## Verification and limits

See unit results, browser journeys, room route, timing and clean install. The delayed runs cover torch ownership, sprint blocking, a vault and capture. The longer room route covers rescue and the hotel interactions without injected delay. Each reported torch time includes both the added delay and server scheduling. No packet loss or mobile radio handoff was simulated.

The poses use the existing stylized characters. The reach and drop are procedural. Body clearance uses horizontal circles. Sleeves, extended arms, hats and torch meshes can still intersect at close angles. Joint checks do not establish clearance of every vertex. Reduced motion intentionally skips some camera easing. A blocked hiding exit tries nearby free positions, with the original point as a fallback if all are obstructed.

The clip uses scripted camera views and a separate audio mix. Software-rendered Chromium and emulated touch cannot establish phone heat or sustained GPU frame rate. A six-human session across real networks remains outstanding. No public deployment was made.

The [hotel plan](ROADMAP.md) covers later expansion and finishing work. No new map area ships in this release.

Lite with reduced motion shows the same actions and the views inside both hiding places.
