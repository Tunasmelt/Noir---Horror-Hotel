# NOIR 0.14.0 · Basement expansion

See the [floor plan](../public/plan.svg), Full views, Lite views with reduced motion and [previous review](REVIEW-v013.md).

## What to try

From the basement lift, skirt the outside of the left tank bank. Follow the low green strips through the boiler entrance, take the first opening on the right and circle the workbench. The second crossover provides a return route. Check the view through each locker before the Silencer enters. During an outage the red emergency lights, signs and green thresholds remain visible.

## What was tested

Both the five-seat and six-seat rooms started at normal spawn positions. Scripted players used the lift in sequence and waited at the same landing. The minimum distance between player centres was 1.12 m in each room. The runner crossed the boiler room and hid in the workshop. After the Silencer cut power the runner left the locker, reached the breaker, restored power and took the lift back to Reception. Other players stayed downstairs. These tests cover a crowded landing and one return trip per room.

An early route sent the runner into the west tank. The test now uses the outside aisle. The collision footprint remains in place. Separate simulations verified a search and rescue at each locker in darkness and a 1.4 m clear channel at each opening. The scene audit counted 4,842 instances across 17 named areas.

- 194 automated checks passed in both the working project and a clean extraction. The production builds matched byte for byte.
- Five Chromium journeys passed, including both lockers, the floor plan and the generator. The extended six-client smoke run passed.
- Both original objective routes reached a majority escape. The arcade route took 53.20 seconds and the suite route took 59.80 seconds with an inactive hunter.

## Limits and next section

The short preview uses scripted in-engine shots and a separate sound mix. The furnace, pressure face and tools are scenery. Camera angles, sleeve contact, brightness and frame rates still need physical device testing. Local scripted clients cannot establish human chase balance or internet performance. Vite warned about a large JavaScript chunk. No public hosting was provisioned.

Next on the [roadmap](ROADMAP.md) are the rooftop, exterior and courtyard approaches.
