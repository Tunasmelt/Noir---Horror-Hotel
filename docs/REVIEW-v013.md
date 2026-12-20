# NOIR 0.13.0 · Service wing

See the [floor plan](../public/plan.svg), Full views, Lite views with reduced motion and [previous review](REVIEW-v012.md).

## What changes in a chase

Turn left at the east end of North Arcade. The linen passage reaches the far side of Laundry, giving an investigator a way around the centre machines. A pursuer who knows the route can meet them at the arcade entrance. Security can see the passage from the new camera. The operator stays in the room while watching. The six small background CRTs still show recordings.

Both sides can start a ten-second spin cycle or an eight-second extractor cycle. They can stop the motor early. The sound pulses are positional. A caption within 14 m lets a player follow the same timings with sound muted. A power failure stops the motors and disconnects the cameras. Restoring power does not restart a cycle.

## Playable checks

| Test | Observed outcome |
| --- | --- |
| Five seats | The runner used the washer, crossed the linen passage while a teammate watched, escaped to the kitchen and started the extractor. The Silencer used the basement breaker. All clients saw the fan and camera turn off. |
| Six seats | The runner started the washer and took the passage. The Silencer intercepted them at the Arcade entrance. The observer left the camera manually. |
| Original rounds | The five-seat arcade route reached a majority escape in 53.20 s. The six-seat suite route took 59.80 s. Both included transmission and a return lift. |
| Guest regressions | Both scripted bed searches, rescues and returns to the arcade passed. |
| Geometry | The scene inventory recorded 4,436 instances. All eleven north openings passed both directions and the rendered clearance check. The catalogue verified 37 placements and 14 reusable designs. |

These were local WebSocket clients using normal movement and interaction inputs. The timings describe scripted paths with an inactive hunter in the objective runs. The pursuit scenarios use a moving Silencer. They do not establish fairness or internet performance.

## Visual corrections and limits

The original tiled wall covered the new east doorway after the collision opening was cut. The enamel panels now flank the opening. The extractor practice start moved clear of the kitchen island. The linen lens was lowered below the first light. The wall arrows were checked from inside the passage. The three new switches were included in the six-rig reach tests on Full and Lite. The largest sampled finger-joint gap was 15 mm. Continuous skin contact and extreme viewing angles still need inspection.

The preview is a scripted render with separate audio cues. The 188 automated tests and focused Chromium checks are recorded in reports. Physical phones and human groups remain untested in this pass. Vite reports a large rendering bundle. The game is packaged for local or self-hosted play. No public service was deployed.

The next planned section is the basement and utility routes. See [the roadmap](ROADMAP.md).
