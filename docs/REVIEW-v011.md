# NOIR 0.11.0 · Reception and Gallery

See the [plan](../public/plan.svg), Full views, Lite views with reduced motion, control and hinge views and [previous review](REVIEW-v010.md).

## What changed for players

A runner can leave Security through the new staff passage and head straight for the roof lift. A Silencer can reach the red button first and force the runner to choose another exit. Anyone already in the opening keeps it clear. The main door now swings south so it cannot cover either button. On a power cut the shutter rises. At the other end of the Gallery, use the blue switch to make it harder to see approaching players. A lit torch still gives away a position.

## Two scripted chases

Both rooms started from normal spawn positions on a local WebSocket server. The clients sent movement and interaction inputs. The timer below begins after the runner has entered Security and arrived at the approach to the staff passage. The Medic also operated the gallery switch in each run. All seats agreed on the dim and restore events.

| Seats | Choice | Result | Elapsed |
| --- | --- | --- | ---: |
| 5 | Silencer entered by the front door | Runner crossed the staff passage and reached the roof | 1.84 s |
| 6 | Silencer armed the shutter and doubled back | Runner hit the barrier and was captured on the way back through the front door | 4.12 s |

The separate objective routes with an inactive opponent reached a majority escape in 53.20 seconds through the arcade and 59.80 seconds through the suites. These runs check connectivity. The chase runs show that a counterplay exists. Neither measures win rates or fairness among human players.

## Verification

- 172 automated tests passed. New checks cover shutter holds, pressing against a closed shutter, sight, sprinting, timed recovery, power cuts, interruption, lighting and both door swings. The hand reach fixtures sampled six rigs in Full and Lite. The largest sampled finger joint distance from its target was 15 mm. Continuous skin contact still needs visual inspection.
- 18 Chromium journeys passed. After reversing the Security hinge and updating the plan, four relevant journeys passed again, including the staff controls and gallery dimmer. The six-seat extended smoke run checked replicated actions. Simulated latency runs included 0, 80, 160 and 240 ms round trips.
- The Full inventory contains 3,947 mesh instances across 14 areas. The local catalogue check verified 37 placements and 14 reusable props. See reports for the raw test results.

## What still needs playtesting

The project uses stylized procedural architecture and articulated characters. Close inspection can still show sleeve and prop overlap. Check extreme camera angles and two people pressing together in a doorway on real devices. The clock faces show fixed times. There is no public server deployment. The browser tests use software rendering and touch emulation. Physical phone performance, real network conditions and human balance still need a live session. Vite reports a large rendering bundle.

The next planned pass covers the guest wing, with distinct rooms, searchable storage, clues, hiding and rescue routes. The full hotel roadmap remains in [ROADMAP.md](ROADMAP.md).
