# NOIR 0.16.0 · Whole-hotel playtest

Full · Lite with reduced motion · [Plan](../public/plan.svg) · [Previous review](REVIEW-v015.md)

## What changed

The kitchen wall finish and a spice shelf covered the open path to Security. The finish and rail now stop at the door frame, and the jars sit over the pantry. Both signs are readable. Practice includes a start on either side. Direction boards mark Gallery junctions. The HUD changes with the room, file count and transmission.

Floor boundaries replace a horizontal distance check for character visibility. Actors on separate floors no longer share footstep cues or observer beams. Both courtyard gates have warm overhead lights and spatial motor and latch sounds. Repeated packets do not repeat the motor cue.

A rescued investigator has a one-second window to move before another direct capture can start. The 20-second limp still applies. Near a captured teammate, face the gate directly to escape or look toward the teammate to rescue. The choice and recovery timer run on the server. These are initial tuning decisions for playtesting.

## Evidence

- A 10 cm flood with open doors reached 110,517 sampled positions across 17 areas, including all 58 practice starts and four lift arrivals. The survey checks each island separately. It cannot establish what a player sees. Separate inventory tests check both cross passages and a Chromium test walks the kitchen route both ways.
- The clean build passed 216 Node tests. Nine Chromium scenarios passed during development. The final build passed the new passage test and repeated the radio and exit drill, giving ten distinct scenarios across the two runs. Full and Lite frames were inspected at player height.
- The catalogue verifier checked 37 placements and 14 prop designs. The powered inventory contains 5,620 instances. Install the optional catalogue dependencies separately with npm ci --prefix mcps/hotel.
- The Lite probe counted writes to scene-root visibility properties over 60 steady updates per location. Reception fell from 872 to 80 per update, basement from 871 to 79 and rooftop from 874 to 82. The probe does not render pixels or measure FPS. Production still has a bundle size warning.

## Network results

| Scripted group | Ordinary extraction | Extraction with one capture |
| --- | ---: | ---: |
| Five seats, west first | 53.2 s | 67.64 s |
| Six seats, east first | 59.8 s | 74.24 s |

Three investigators escaped in each route. Both guest-room groups also completed a search, capture, rescue and return to the arcade. Separate six-seat tests injected 0, 80, 160 and 240 ms round-trip delay. The slowest case recorded torch consensus in 304 ms. The [reports](../reports/) include route events, the movement survey, latency results, visibility counts, the extended six-client test and build logs.

## Remaining checks

These scripted clients take turns on the route and cannot establish human balance. The video uses staged camera paths and a separate audio mix. Test sustained frame times, temperature, initial hand loading, dark silhouettes, crowded rescues and escape input on physical phones and a public network before release.

A cold Full capture showed the world before the asynchronous hand rig appeared. Repeating the passage after the rig loaded restored the hand and torch. Measure this delay on target hardware.
