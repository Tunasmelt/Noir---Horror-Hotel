# The Hollow Hotel · proposed path to a complete map

The 0.16.38 playtest has seventeen named areas on three levels. The north wing gives players two routes between Room 101 and Security. Physical devices and human multiplayer sessions remain to be verified. See [the test guide](PLAYTEST.md).

| Stage | Focus | Playable check before moving on |
| --- | --- | --- |
| 0.10 · complete | North Arcade, Rooms 103 and 104, Winter Salon, Laundry and the lobby floor plan. | Nine openings checked both ways. Five and six seats completed the records, transmission and extraction route. |
| 0.11 · complete | Reception canopy, world clocks, lounge, switchable gallery lighting and a staff passage to Security. | A runner reached the roof through the passage in a five-seat room. In a six-seat room the Silencer blocked the same route and intercepted the runner at the main door. Human balance testing remains open. |
| 0.12 · complete | Four distinct guest rooms with personal effects, four drawer hints and six places to hide. | Five and six connected seats verified both north bed searches, capture, rescue and two players returning to the arcade. |
| 0.13 · complete | Monitoring rack, powered extractor, washer and east linen passage. | Two new openings checked in both directions. Scripted pursuit ended in either a kitchen getaway or capture at North Arcade. |
| 0.14 · complete | Generator hall, boiler room, workshop, utility loop and two lockers. | Five and six connected seats reached the basement together. A runner hid, left under emergency lighting, restarted the generator and returned to Reception. |
| 0.15 · complete | Expanded rooftop, hotel exterior and courtyard approaches. | Tested the radio and both gates with a capture in the outer lane. Checked silhouettes in rain in Full and Lite. |
| 0.16 · automated pass complete | Whole-hotel survey, route signs, gate lights and sound, floor visibility, rescue and extraction. | Reached all 17 areas and checked 58 practice starts plus four lift destinations. See REVIEW.md. |
| 0.16.1 · automated pass complete | First-person loading, room preparation, three-second countdown and compressed delivery. | Delayed hand loads, interrupted practice, five and six ready seats, injected delay and touch emulation. |
| 0.16.2 · automated pass complete | Opt-in local frame reports, additional Lite scaling, player rotation and multi-room stress. | See REVIEW.md for headless testing and remaining device work. |
| 0.16.3 · automated pass complete | Animated bounds, wall visibility, timeout and team statistics. | Compare both gallery directions, run scripted timeouts and check exported match totals. |
| 0.16.4 · automated pass complete | Window visibility, rendering workload and scripted route comparisons. | Compare Full and Lite images and record frame cost by area and active minute. |
| 0.16.5 · included in 0.16.6 | Animated shadow visibility, optional GPU samples and sustained room exercise. | Compare the six-role replay, all flashlight settings and two quality levels. |
| 0.16.6 · automated pass complete | In-browser Gallery comparison and shadow regression fixes. | Check 125 frames, verify fixed resolution and test cancellation, hidden tabs and exports. |
| 0.16.7 · automated pass complete | Remote flashlight selection, initial aim and local feedback. | Check the fixed blackout comparison and six-seat torch agreement. Physical devices and human trials remain open. |
| 0.16.8 · automated pass complete | Moving Gallery approach, beam handoff and close-range highlight control. | Compare 90 frames and both graphics modes. Device and human testing remain open. |
| 0.16.9 · automated pass complete | Kitchen pursuit, doorway acoustics and remote lamp visibility. | Verify both qualities, four door panels, stale movement and the five- and six-seat shutter routes. |
| 0.16.10 · automated pass complete | First-person wrist alignment, latch ownership, predictive torch clearance and two-way traffic. | Test both sides, opening and closing, all four doors and two simultaneous use requests. |
| 0.16.11 · automated pass complete | Third-person latch contact, stance and flashlight clearance. | Compare the Kitchen replay and delayed observer packets in five- and six-seat rooms. |
| 0.16.12 · automated pass complete | Third-person record and battery pickups. | Verify the reach, award, transfer and stow in Lite and Full and contest a record in delayed rooms. |
| 0.16.13 · automated pass complete | Third-person capture and rescue. | Compare both hands at shoulder height, body spacing, torch stow and interrupted reaches. |
| 0.16.14 · automated pass complete | Hiding and searching from a teammate’s viewpoint. | Inspect forced exits, lamp suppression, competing entries and interrupted searches across eight hiding spots. |
| 0.16.15 · automated pass complete | Vaults and landings from a teammate’s viewpoint. | Verify both arms and boot clearance, torch recovery and a denied landing followed by a clear retry. |
| 0.16.16 · automated pass complete | First-person vaults. | Compare wrist placement, camera rise and landing recovery on landscape, portrait and reduced motion settings. |
| 0.16.17 · automated pass complete | First-person hiding and searches. | Inspect hands, torch visibility and camera recovery when entering, leaving or being discovered. |
| 0.16.18 · automated pass complete | First-person capture and rescue. | Check reach, contact, interrupted recovery and torch return from both viewpoints. |
| 0.16.19 · automated pass complete | Injured movement after rescue. | Compare limp, crawl, turning, standing and light recovery from first-person and teammate views. |
| 0.16.20 · sprint follow-up | First-person and teammate sprint, fatigue, flashlight grip and recovery. | Check exhausted sprint, reduced motion, Full/Lite grip, wall tuck and multiplayer simulation. See REVIEW-v01620.md for browser coverage. |
| 0.16.21 · crouch and corner peek | Camera sweep, crouch arms, planted observer torso and flashlight clearance. | Full/Lite posture, portrait reduced motion, interaction interruption and network regression. |
| 0.16.22 · movement transitions | Directional arm inertia, bounded turn bank, discontinuity reset and frame-rate-independent lamp lag. | Check normal and reduced-motion starts, stops, reversals, turns and interaction cancellation. |
| 0.16.23 · first-person footing | Sole-aware stance anchors, visual floor clearance, contact shadows and body re-entry. | Sample six cast rigs in both qualities, side-steps and turns, verify downward gameplay and reduced motion. |
| 0.16.24 · footstep audio | Stride-crossing contact material, bounded cue replay prevention, distinct landing Foley and boost-based breath. | Verify all five finishes, mute/resume, delayed observer poses and landing sequence. |
| 0.16.25 · clothing refinement | First-person clothing and visible body seam refinement. | Check the cropped waist and knees in stance, sprint and crouch across six roles, both qualities and portrait. |
| 0.16.26 · pickup continuity | First-person interaction reach and item stow continuity. | Check transitions from movement to reach and back, interruption, both graphics tiers and remote ownership. |
| 0.16.27 · interaction clearance | Interaction clearance near counters, walls and doors. | Review reachable targets from oblique and crouched viewpoints, preserve shared use rules and flashlight clearance. |
| 0.16.28 · inspection exchange | First-person flashlight and supporting wrist visibility during item inspection. | Refine the stowed lamp transition and alternate-hand recovery under interruptions; preserve lamp state and battery rules. |
| 0.16.29 · implemented | Inspection aim and view-model placement during rapid turns. | Check screen-edge readability, grip alignment, reduced motion and interruptions without changing the camera or match rules. |
| 0.16.30 · implemented | Local mixer, game settings, observer pickups, network packet and rendering improvements. | See REVIEW-v01630.md and SETTINGS.md. |
| 0.16.31 · implemented | Controller, touch slots, draw limits, Lite batching and arm clearance. | See REVIEW-v01631.md, SETTINGS.md and Session.html. |
| 0.16.32 | Server-authoritative round debrief, anonymous report download and offline playtest log import. | Completed and interrupted rounds, original group size, privacy, phone layout and restart checks. |
| 0.16.33 | Private server hardening: validation, admission, capacity, expiry and aggregate metrics. | Real-socket adversarial checks, reconnect, stress and browser compatibility. |
| 0.16.34 | Authenticated private HTTPS/WSS hosting, deployment configuration and session-bound reconnects. | Local TLS-tested; external DNS, Caddy container run and live internet joins remain. |
| 0.16.35 | Animation continuity, foot contact and tight-pose clearance. | Twelve Full/Lite rigs, buffered gestures and contact measurements; visual and human device checks remain. |
| 0.16.36 | Repeatable release qualification: clean install, build, browser, container, objective routes and measured transport load. | See QUALIFICATION.md; public host and human device checks remain separate. |
| 0.16.38 | Host-controlled multiplayer bot fill with a separate AI capacity ceiling. | Check mixed rosters, shared readiness, reconnect, operator controls and load. |
| 0.16.37 | Local full matches with bots; separate password-protected server administration. | Validate both match outcomes, AI routing, rescue, session security and operator room controls. |
| Release qualification | Live remote deployment and real-device human sessions. | Five/six-player balance, long network endurance, measured host capacity and optional visibility-aware protocol. |
| 1.0 | Release candidate after device, network and human playtests. | Confirm every intended area is reachable, complete and consistent across clients. Document known limits and hosting requirements. |

For each section, start with the playable route and a collision test. Add furniture, interaction points, surfaces, lighting and sound. Verify a complete chase, rescue and exit from both viewpoints before starting the next section. Update HOTEL.md, the placement catalogue and the scene survey as geometry changes.
