# NOIR 0.15.0 · Rooftop and courtyard

Full · Lite with reduced motion · [Plan](../public/plan.svg) · [Basement review](REVIEW-v014.md)

## What changed

The roof footprint grew from 168 to 320 m². Condenser banks create new choices around the radio. The catwalk links both sides behind the masts. The courtyard has upper windows and balconies, planted cover, rain rings and two labelled gates. Both grilles descend on transmission. Use Escape before the threshold. The street beyond it is scenery.

## Multiplayer results

Four local WebSocket matches ran from normal spawns through the three records, transmitter and majority escape. Scripted clients used movement and action messages. All clients agreed on evidence, transmission, escaped seats and outcome. In the two pursuit runs the Silencer followed the fourth investigator to the outer lane and captured them. Three others escaped through both gates while the capture remained in effect.

| Seats | First gate | Ordinary round | Round with capture |
| --- | --- | ---: | ---: |
| 5 | West | 53.2 s | 67.6 s |
| 6 | East | 59.8 s | 74.2 s |

The controllers take turns moving. These times include scripted waits and do not measure human chase balance. See ordinary rounds and pursuit rounds.

## Verification

- Clean dependency install, plan generation, production build and 206 Node tests passed. The build retains a large chunk warning.
- Four Chromium checks covered station interactions, phone-sized plan navigation, basement practice and the roof and gate drills. The extended six-client test also exercised remote torches, hiding, rescue, lifts and disconnect behaviour. See reports/room-test.txt for exact coverage.
- The local catalogue check verified 37 placements and 14 reusable props. The scene survey contains 5,592 instances. The skyline was moved clear of the North Arcade after an initial clearance failure.
- In the staged rain views the white mask reads clearly against the lit opening. Dark coat edges lose contrast in shadow. Check visibility at longer distances during human playtests. The film is a staged in-engine preview with a separate audio mix.

## Remaining checks

No physical phone, public server or human match was used. Measure frame pacing, battery drain, connection latency and rescue priority during contested escapes in the whole-hotel pass. The finish line remains an interaction. The alternate lanes do not add a third exit.
