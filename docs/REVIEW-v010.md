# NOIR 0.10.0 · North wing review

Start with the [floor plan](../public/plan.svg), Full views and Lite views with reduced motion. See the [previous review](REVIEW-v098.md) for capture and rescue.

## What a player can do

Leave Room 101 beside the wardrobe and look east. The direct route follows the red carpet to Security. Columns interrupt sightlines and allow a player to pass on either side. The longer route goes through 103, 104, Winter Salon and Laundry before rejoining the arcade. Every new room has at least two open connections. Doors marked 105 and Staff are boarded and locked. The layout adds a nominal 336 square metres to the ground floor before subtracting walls and furniture.

The four north interiors are an initial playable pass. Navigation cues include different bed colours, a piano, the clock and three washers. The new beds do not support hiding yet. Both existing guest rooms still provide a bed and wardrobe. The new rooms have no additional objectives. A player can still win by the original routes.

## Full round checks

Each run began at the normal spawn. A scripted investigator walked to the Room 102 and Room 101 records, crossed the new wing to Security, took the third record, used the right lift, transmitted and returned to the courtyard. Two teammates then followed through the exits. Actions ran on the ordinary gameplay clock, including door swings, pickups and lift transfers.

| Route | Seats | Third pickup started | Transmission started | First escape started | Majority reached |
| --- | ---: | ---: | ---: | ---: | ---: |
| Arcade, first exit west | 5 | 22.44 s | 31.36 s | 44.88 s | 53.20 s |
| Suites, first exit east | 6 | 29.04 s | 37.96 s | 51.48 s | 59.80 s |

These are elapsed server simulation times from two local WebSocket runs. Each client agreed on records, transmission, escaped seats and outcome. The fixed-step checks also tested each combination of five and six seats, both routes and both first exits. The alternate path took 6.60 s longer at walking speed. The Silencer was stationary. The times only measure travel and interaction overhead. A live chase may change the value of each route substantially.

## Verification

- All nine openings passed travel and sight checks both ways. Capture and rescue succeeded through the opening and failed across the adjoining wall. Sprinting cleared both sides of the pillars. Perimeter checks include the two locked ends.
- In the powered Full inventory, no mesh bounds crossed a 1.40 m wide opening between heights 0.06 m and 2.05 m at the sampled thresholds. This leaves headroom for the standard standing camera. It does not establish perfect clearance for every animated sleeve or outstretched arm.
- The room regression exercised the original service, capture and rescue route. The latency run exercised the existing sprint and capture scenario with injected delay. The full north routes were run on loopback without injected delay.
- See the unit report, browser checks, inventory check and rebuild notes.

## Open work

The production build still warns about the Three.js chunk size. Chromium ran on software graphics. Physical phone thermals, real network performance, doorway camping and route balance with five or six humans need separate playtests. No public server was deployed. The film uses seven scripted takes and a separate sound mix. The next proposed section is the reception and gallery chase loop in [ROADMAP.md](ROADMAP.md).
