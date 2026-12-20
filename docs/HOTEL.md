# Hollow Hotel · Asset and placement guide

The reference palette is burgundy carpet, oxidized green, dark walnut, warm brass and cool window light. Reserve bright gold for evidence, turquoise and ivory polarity marks for spare batteries, blue for transmission and green for exits. Readability depends on silhouette and lettering as well as colour. Rain, steam-like haze and worn paper support the abandoned hotel setting.

## Placement review

Coordinates are metres on the X/Z floor. The gallery faces negative Z from investigator spawn. The basement and roof are separate islands loaded locally. The central desk, four room doors, two original cross passages, nine openings in the north wing, two vault lanes, lifts, eight hiding spots and courtyard gates define the playable routes.

| Area | Architecture and existing contents | Reusable objects and rules |
| --- | --- | --- |
| Reception | Brass canopy, three clocks, timber desk, ledger, bank lamp, wall keys, lift grilles, runner and signs | Bell, telephone, loose key and valise. The telephone gives the gate hint. Keep the centre clear for a vault. |
| Gallery corridor | Two upholstered settees, paneled walls, picture frames, beams, lamps, door hardware, loose paper and stain trail | Two luggage pieces by the west wall. The east wall carries a clock and a battery shelf. |
| North Arcade | Walnut and brass columns, runner, clock, locked west door and linen entrance | A clear lane on either side of the columns links Room 101 and Security. |
| Rooms 103 and 104 | Red and green guest beds, window bays, travel cases | Keep the connecting path at Z −19.5 clear. Both beds accept hiding and searches. The dressers by the windows carry a typewriter and a camera. |
| Winter Salon | Upright piano, rug, two urns, window | Piano is a solid sight break. Allow a lane to the north and west. |
| Laundry | Tile, three machines, linen, crate | Use the south opening to return to Security via the arcade. |
| Room 101 | Maroon bedding, rug, lamp, dresser, wardrobe, curtains and record | Microphone, clock, ledgers and key. Approach from the front between the bed and the drawers. |
| Room 102 | Green bedding, wardrobe, rug, lamp, dresser, window and record | Music stand, valise, books, bottle and cup. Use Evidence practice for close review. |
| Security | Six recorded screens, linen camera rack, file storage, watch desk, papers and record | Staff shutter switch, recorder and cup. The record sits on the desktop. The monitor opens the corridor camera under power. |
| Kitchen | Pantry, worktop, sink area, vent, cookware, plate stack, drawers, island and record | Bottles, cup, cloche and battery. Keep the island clear end to end. |
| Boiler room | Banded furnace, pressure face, pipes, west locker | Enter west of the generator. Both crossovers reach the workshop. |
| Workshop | Maintenance table, tool chest, spanners, east locker | Keep the outside lane clear of the bench. |
| Basement | Pipes, generator banks, red warning lamps, breaker and return lift | Two dial gauges and a chest supporting a battery. Preserve the walkway to the generator. |
| Courtyard | Facade, stone paths, lamps, fountain, two marked exits and rain | A pair of planted urns along the outer walls. Keep both gate approaches open. |
| Rooftop | Parapet, skyline, aerials, air handlers, transmitter, return lift and rain | A recorder by the console and a battery on a utility chest. Keep the radio accessible. |

## Sources of truth

The catalogue includes 14 reusable meshes and 37 placements. assets/catalogue.json records origins, bounds, layer, interaction, mesh cost and footprint. Source placements are in shared/placements.js. Run npm run props after edits. GLBs are portable copies of the Full geometry. The browser constructs both quality tiers locally, sharing geometry within a floor set. Small tabletop accents inherit their support collision. They are scenic unless their entry has an interaction. A shelf battery uses the same first-person transfer as the dossier.

Existing architectural details remain instanced in kit.js and the room modules lobby.js, rooms.js, service.js, exterior.js and details.js. Their individual screws and trim pieces are outside the prop library. Hotel-wide collision, spawn locations and service anchors live in shared/world.js, shared/match.js, shared/props.js and shared/vault.js. The four interactive dossiers are generated in evidence.js with readable procedural covers. The flashlight and hands are view models. The original project-authored scenery requires no downloaded texture pack. Preserve CAST-CREDITS.md and motion/LICENSE for the character assets.

## Chase details in 0.9.5

There are four printed departure slips at each of three points, along the runner at (0, 3.55) and (−0.16, −2.24) and in the kitchen at (9.65, 7.14). The reception and kitchen vaults have brass tags under the ledge. The slips can move within a small area for the rest of the round. Tags swing about fixed mounting pins. These are visual and sound cues with no new collision volumes. They are assembled in the room, outside the 14-object catalogue.

## Hardware in 0.9.4

Each guest dresser has one working upper drawer with a folded staff memo. The lower handles are decorative. Both guest wardrobes open along a track. The kitchen worktop has one green sliding panel with a brass pull and a clockwork timer behind it. Use the front approach at X 11.1, Z 7.71 and face east. A fixed solid protects the worktop edge. The rooftop transmission approach has a grated strip between Z −3.8 and 3.8. The remaining roof uses stone footfalls.

These parts are built by the game to animate in place. The archive's 14 individual GLB props and two beds remain separate. See SPEC.md for timing and controls.

## Reception in 0.9.3

The bell sits on the original counter at (0.606, 1.177, −6.28) metres. The knob rests at 1.348 m and travels down 18 mm. The moving vertices belong only to the upper plunger. The catalogue marks its interaction as ring. The portable GLB contains the resting shape. The engine animates it from shared state. The practice position (0.606, −5.18) is clear of the suitcase and outside the central vault lane. The telephone remains to the right. No footprints changed.

## Changes in 0.9.2

A single projected light follows the occupied window room. The kitchen and guest windows retain cool illumination during an outage. The reception desk, wardrobes and other opaque fixtures now cast selected shadows in Full. Local contacts under 25 fixed objects keep small props grounded. Movable packs have no stationary shadow decal. The original floor footprints remain in place.

The three-channel wear mask varies wall damage, rain streaks and roughness across the building. The runner fades along a walking line. The Full surfaces add wood scuffs, patinated brass, stained plaster and worn tile. The gallery and bed captures in previews/Hotel-v092.jpg are paired with previews/Blackout-v092.jpg and previews/Lite-v092.jpg.

## Changes in 0.9.1

| Area | Update | Check in practice |
| --- | --- | --- |
| Reception | Marble counter, fluted panels, key tags and lamp pull | Take the vault through the middle |
| Gallery corridor | Woven medallions, framed art, narrow brass ribs and ceiling trim | Approach the clock shelf from the centre |
| Room 101 | Burgundy drape, piped pillows, new dresser and brass fittings | Hide beside the bed and examine the clock |
| Room 102 | Jade drape, rain-streaked skyline, paneled nightstand and two drawer pulls per row | Take the file clear of the cup |
| Kitchen | Glazed tile, jars, sink fittings, worktop and drawers | Vault the clear island and collect the pantry pack |
| Security | Six recorded hotel views, physical CRT controls and desk drawers | Cut power and check the active corridor camera |
| Basement | Gauge clearance, panel hardware and pipe runs | Reach the centre switch from the lift |
| Courtyard | Window sills, gate pillars, falling water detail and wet leaves | Approach either exit |
| Rooftop | Fader banks, radio scales and cable risers | Reach the transmitter from the return lift |

The new geometry follows existing supports and solid footprints. Thin trim, soft hems and overhangs do not block a player. The two beds are reusable furniture in assets/furniture. They are separate from the tabletop and floor prop catalogue. Follow VISUALS.md for development commands.

## Complete scene survey

assets/scene-inventory.json contains 5,620 mesh instances in the powered Full scene. An instance can be a building, screw, decorative strip or one merged prop. The number of unique reusable prop designs is 14. Each row has a room, primitive or authored name, triangle count, world centre and axis-aligned extents. Room assignment uses the centre of the bounds, so a shared wall only appears once. Exterior skyline detail is assigned to the roof. The file also records collision rectangles and interaction points. Actors, particles, light sprites and the first-person overlay are outside the count.

| Area | Mesh instances |
| --- | ---: |
| Reception | 760 |
| Gallery corridor | 440 |
| Room 101 | 299 |
| North Arcade | 214 |
| Room 103 | 190 |
| Room 104 | 184 |
| Winter Salon | 170 |
| Laundry | 131 |
| Linen passage | 97 |
| Room 102 | 414 |
| Security | 345 |
| Kitchen | 321 |
| Basement | 303 |
| Boiler room | 152 |
| Workshop | 137 |
| Courtyard | 661 |
| Rooftop | 802 |

With the Vite development server running, execute node tools/review.js audit to refresh this survey, node tools/review.js props to render the object sheet, or node tools/review.js 118 178 318 to inspect key frames in previews/frames. Set CHROMIUM_PATH if using a locally installed Chromium. Run the review commands sequentially. Changing the geometry also requires npm run props before the production build.

## Packing and storage in 0.9.6

The gallery stack rests at 0.514 m. The handles fold against the fronts and leave the leather straps clear. The upper case has a tinted finish. The service chests on the roof and in the basement use six boards across the lid and recessed joints. Batteries sit at 0.656 m between the straps. Two downward rays per support check the surface beneath the load on both quality tiers. Check the original room footprints again if the width or depth changes. The cases and supply chests are scenery. Take the battery directly.

In practice the weather now has a separate clock. Full shows a small amount of drifting dust inside the local beam, suppressed outdoors, under reduced motion and on Lite. A lower flashlight intensity on worktops keeps the brass and battery markings legible.

## Service controls in 0.9.7

Reception has one telephone with a separate handset and a flexible cord. The suitcase sits clear of the approach. The Full survey includes new brass door returns on both sides of each jamb, two slatted guest wardrobes, generator controls in the basement and working panels in Security, Reception and on the roof. The prop viewer shows the assembled phone. Its parts move in the hotel renderer. The live security view looks down the gallery. The other desk displays are stills.

## Reception and Gallery in 0.11.0

Follow the amber light under the brass canopy to find the desk. The Paris, Dubai and Tokyo clock faces are decorative and show fixed times. Keep the desk centre clear for vaulting. Both upholstered seats have a solid footprint 0.81 m wide and 1.86 m deep at X ±3.425, Z 8.85. Their upholstery and walnut trim give the two sides different colours in torchlight.

The staff opening is 2 m wide at X 4, Z −8.2. The roof lift sits to the west and Security to the east. The main Security door folds south to leave both shutter controls exposed. The gallery switch is on the west wall at Z −1.65. These fixtures use the room geometry and materials. The standalone model viewer still holds 14 props.

## Field notes for Rooms 101–104

All four dressers have a marble top at 0.96 m and a movable upper drawer. The new north dressers sit at Z −21.03 m with centres at X −11.05 and −2.88 m. Test the case bounds and both lanes alongside the dressers before moving them. The guest effects use instanced room geometry. The reusable GLB catalogue still contains 14 designs. Use the on-screen memo for legible directions. The small printed card in the tray carries the matching short title.

## Service wing

The east run is 2.8 m wide before wall trim. The two openings sit at X 14 and Z −12 or −19.48. The service side has metal footfalls, exposed pipes, brass floor strips and overhead lamps. The middle washer faces west. Leave a clear approach between it and the Laundry entrance. Its drum and the guarded kitchen fan are separate moving assemblies. The hood switch stands beside the sink at the north end of the range. Keep the island top free for vaulting. The linen camera lens sits below the first overhead fixture.

## Basement in 0.14.0

The north wall moved from Z −6 to −15. The 14 m width adds 126 m². Service doors at X −45 and −35 flank the breaker. The partition at X −40 has openings at Z −8 and −12.5. Each of the four openings measures 2 m before trim. Red lamps and illuminated thresholds work during an outage. The two lockers bring the total number of hiding places to eight. Equipment built into the rooms uses procedural geometry. The freestanding prop catalogue remains at 14 models.

## Exterior in 0.15.0

The parapet centre lines enclose 20 × 16 m. Follow the 1.5 m steel catwalk behind the antennae. Two condenser banks and four signal posts separate the outside lanes. The courtyard uses paired planted beds, upper storeys with balcony rails, three courtyard wall openings including the hotel entrance, and two recessed grilles. The lit buildings beyond the gates are scenery. The west gate is at x = −4 and the east at x = 4. Facing the exits from the fountain puts west on your right.

## Whole hotel in 0.16.0

The Gallery has suspended brass and green direction boards. Tungsten lights mark both courtyard thresholds. The kitchen wall finish begins at x = 8.5 m. The spice rack sits over the pantry. Preserve 1.70 m of clear width to 2.20 m high through the centre of each crossover. Check the directional signs at standing eye level.
