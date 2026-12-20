# NOIR 0.12.0 · The guest wing

See the [floor plan](../public/plan.svg), Full views, Lite views with reduced motion and [previous review](REVIEW-v011.md).

## The playable route

From Room 101 go north through the arcade. The red bed in Heron faces east. Its drawer points to the shutter beside Security. The green bed in Swift faces west. Search its drawer for the route through the salon and laundry. A player hiding under either bed can turn toward the doorway and watch the floor. A Silencer must approach to search. There are six hiding places in total.

The microphone and printed score in the original rooms, the typewriter in 103 and plate camera in 104 are decorative. Search the brass drawer pulls for the clues. The four original objective records retain their existing rules.

## What was tested

- 180 automated checks passed. These include interrupted and competing searches, moving grips, bed orientation, safe exits, rendered suitcase clearance and both objective routes.
- Eight distinct Chromium journeys passed across the development and clean builds. The old Room 102 test initially expected the rooftop hint. It now checks the basement hint. Four affected journeys were repeated from a clean build, including the new Heron and Swift practice test.
- In two local WebSocket rooms, scripted clients used regular spawn points and player inputs. Five seats tested 103 and six tested 104. In each, a player searched the dresser, hid and was discovered. Another player rescued them and both left for the arcade. Both scenarios passed twice.
- The three-record, transmission and majority escape scenario finished in 53.24 seconds via the arcade and 59.84 seconds via the suites. The Silencer was inactive in these timing runs. The separate Reception pursuit checks passed after the test driver refreshed sprint inputs before the server's 400 ms input expiry. The server expiry is unchanged.
- A six-seat extended smoke run checked replicated torches, interactions, capture and rescue. The Full scene audit recorded 4,224 instances. The catalogue verified 37 placements and 14 reusable designs.

## Visual review and limitations

The first layout placed a suitcase inside the edge of the Heron dresser. Both north desks were repositioned. The test now checks each rendered case against its marble top footprint and verifies both walking lanes. The clip is a scripted render with a separate sound mix. The large JavaScript bundle warning remains. Close camera angles can expose sleeve or prop intersections. Real phone performance, internet latency and fairness among humans were outside this pass. The server runs locally until hosted.

The next section in the [roadmap](ROADMAP.md) is Security, kitchen, laundry and service routes.
