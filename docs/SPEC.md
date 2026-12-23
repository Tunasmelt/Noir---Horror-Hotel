# NOIR · Game specification

## Aim and scope

Players should be able to read the hotel by lamplight, recognize danger by sound and make a choice between speed, concealment and helping a teammate. One Silencer pursues a team through an evacuated hotel. The primary playtest size is five or six players. A private room supports two through six. Solo practice teaches each action.

## One round

1. The host creates a room and shares an invitation. Participants join before the host starts. The server picks a Silencer randomly. Investigators start in the gallery.
2. Within 15 minutes investigators recover three of four records. The team shares progress. A player must remain within reach until the fingers close. A captured teammate takes priority over a pickup.
3. Take the right lift behind reception, transmit at the rooftop radio and return. Leave through either courtyard gate. A strict majority of the investigators must escape. With five investigators that means three.
4. The Silencer can capture nearby visible investigators, search hiding places and cut power at the basement panel. Free teammates can rescue captives. A rescued player limps for 20 seconds and can crawl. If no free investigators remain before the majority escapes, or time expires, the Silencer wins.
5. A lost connection pauses the room while the seat is reserved. Explicit departure ends the round. On restart roles and match resources reset.
6. In the results lobby, remaining participants see an anonymous debrief from the ended server snapshot. Interrupted rounds count for neither side. Original seat count, elapsed simulation time, records, radio, escapes, captures and rescues can be exported locally; no player IDs, room codes or reconnect tokens are included. A new lobby joiner does not inherit the old debrief.

## Reception bell

Press Use from the front of the desk, within 1.58 m, looking toward the bell within 0.24 radians horizontally. The simulation checks sight to the front of the desk and rechecks the player at 39% of a 410 ms press. The first valid strike starts a room-wide four-second cooldown. Repeated snapshots carry one strike number. An interruption before contact cancels the strike. The interaction works in a blackout. Either side can ring it. No objective or score changes.

For 1.5 seconds, players within 18 metres get a reception caption. A synthesized chime sounds once per strike and becomes quieter and duller behind obstructions. The nearby telephone remains a separate action. The cue is designed for human players. The solo chase opponent has no special response to a bell.

## Inspection in 0.9.2

A short press still picks up the targeted item. Holding Use through approximately 0.55 seconds of the 0.82-second action enters inspection if the local player owns the confirmed pickup. Award time is unchanged at 40% of the action. The client holds its own visual pose at 71%, after the lift. The side-to-side angle is limited to 0.66 radians in either direction and tilt to 0.31 radians. Release plays a 255 ms stow. Reduced motion skips the extra easing into close view.

One of four notes gives a route hint on a file. A charge strip shows the pack’s nominal 60 points. Each reveal is local to the collector. Other clients see the pickup animation and world object removal. No extra use packets, time extension, repeat award or additional inventory slot is required. Inspecting does not pause the round or confer protection. Sprinting, vaulting, hiding, capture, switching to CCTV, ending the round or changing practice location clears the local hold.

## Controls and balance

WASD moves, left Shift sprints, C crouches, Q and R lean, F operates the flashlight, E uses the prompt, Space vaults. Drag to aim in practice. Touch controls are press-and-hold for movement. Corner peek changes only the camera and visual posture, by at most 0.45 m with an obstruction-aware sweep. It does not alter the movement collider or interaction origin. Reduced motion retains the lateral view but removes the peek roll. Directional start, stop and turn weight shifts are visual only; additional turn banking is capped at 0.024 radians and disabled in reduced motion. Walking is 3.3 m/s, sprinting 5.7 m/s after 320 ms. The Silencer retains a 9% speed bonus. Sprint uses 20 stamina/s. Regeneration waits 650 ms, then restores 14/s. At exhaustion 30% permits running again. Vaulting costs 22 and takes 560 or 740 ms. Closed doors obstruct sight, sound and movement. A blackout lasts 40 seconds with an 80-second switch cooldown. Short random outages also occur.

## Review criteria

A first-time player should be able to make the crossing on a visible cue, pick up an item without seeing a duplicate, understand a failed interaction and recover from depleted light. Test with sound muted, reduced motion and both quality tiers. Verify an investigator can reach both exits from spawn. Measure mobile performance on hardware before claiming a frame rate. Private, ephemeral rooms and self-hosting are in scope. Accounts, commercial matchmaking, voice chat, public deployment and persistent progression are outside this build.

## v0.9 behavior

A 100-point flashlight draws 100/180 points per second while used. Below 15% the beam dims. Each turquoise pack provides 60 points with a cap of 100. Four packs are shared across the round and collected individually. A player facing away, out of reach or at 99% or more cannot take one. Battery practice replenishes its one shelf pickup on entry. Ordinary practice locations retain battery and file state.

A pickup uses a 0.82-second animation. The server validates again at 40% progress, awarding a single record or pack. The local view switches from world geometry to a projected copy and pulls it down into the inventory. A hand pose is computed from the projected grip, the current field of view and the model orientation. A held file is visible only during transfer. Decorative objects cannot be carried around the hotel.

The investigator pulse responds inside 13 metres. A blocked sight line reduces its level. The original eight-second score fades up during a close visible pursuit and falls away under cover. Exertion and injury shape breathing. The timed solo opponent can remember a lost target for 1.55 seconds, hear a sprint within eight metres and choose a clear approach around reception. This logic is confined to the drill.

## Moving hardware and distractions in 0.9.4

Door panels, the brass lever and the wrist use one pivot calculation. A newly opened door swings away from its opener. The hinge stays fixed through a reversal. The hand tracks a point 133 mm along the lever while it turns by up to 0.56 radians. Test sight and travel against the moving leaf.

Face the front of the guest dresser or kitchen cupboard within 1.53 m. The simulation checks reach again 250 ms into the gesture. A guest drawer slides out to show a memo about the right lift. It closes by 2.7 s and gives no record credit. A wardrobe slides on entry, exit and search. The spot is reserved immediately and the server resolves a search at contact. The panel takes 0.8 s to cycle. The smaller moving fittings share the furniture's fixed collision footprint.

The kitchen panel closes by 6 s. Once fully open, either side can wind the timer before 5.4 s. At contact after 160 ms, the first valid wind starts a shared 12 s cooldown. The timer rings 4 s after contact. The 1.6 s caption reaches listeners within 18 m even on mute. Obstructions muffle the audio. It gives away the kitchen location without identifying who set it. The alarm gives no points. The practice opponent has no special response to it.

A tap leaves the flashlight in hand. Hold a confirmed record or battery to bring the second hand up. The light keeps its existing state while the torch model is lowered. Release to stow. This local inspection has no inventory or network cost.

The two feet sample opposite sides of the path. Carpet softens footsteps, wood carries them further in the mix and tile has a brighter attack. Stone shortens stride most. The metal walkway at the transmitter has a distinct ring. Surface changes affect sound, cadence and view motion. The client uses the displayed stride crossing for the sampled material and alternating stereo cues. The cue cursor avoids repeated predicted/interpolated contacts, suppresses stale bursts after cuts, and uses a separate fresh landing event for vault impact. Briefly missed crossings may be omitted. Floor acoustics and server pursuit behavior are unchanged. Travel speed and stamina costs stay the same.

## Body, pursuit and remote presence in 0.9.5

Look down up to 1.54 radians. The local body loads as the player looks down and draws below −0.61 radians. Hiding, CCTV, capture, escape and an injured low crawl suppress this view. The collision radius, eye height and vault path stay unchanged.

A sprint above half boost within 0.62 m of a pile disturbs its four slips. The offset is bounded to 0.72 m on each axis from its origin. The papers settle and remember their position. A pile can move again after 1.1 s. A landing within 2.85 m of the brass tags produces one damped swing. Both effects emit a positional cue within 11 m. Reduced motion skips airborne animation and tag swing. These cues are for players. The practice opponent retains the existing pursuit logic.

Rooms accept bounded pitch from −1.54 to 1.3 radians. Other players see the right-hand flashlight and lit lens while standing or moving, with the prop stowed during a vault, crawl, capture, camera use or concealment. Full allocates up to five remote beams. Lite projects one eligible remote beam and retains all visible lit lenses. A clear beam crossing the view 1.25 to 6 metres ahead can outweigh up to 3.6 metres of distance. At close range, character surfaces cap the light from flashlights at its 2.2 metre strength. The current owner enjoys a 0.65 metre margin. Online toggles preview until the next input packet. A freshly switched beam starts at its first lit aim while movement stays buffered. An 85 ms buffer smooths pitch, yaw, lean, gait and the remaining reach time when both packets belong to the same action. A new action, interruption, teleport or capture uses the current state. The server owns item awards. A held inspection remains private.

## Contact and light in 0.9.6

The local lamp tests the space ahead along the right shoulder against existing collision footprints from 0.22 m to 0.92 m. The hand yields quickly and recovers more slowly. A teleport or reduced motion applies the current clearance directly. This is a visual response. It does not move the player or change which item can be reached.

A 255 ms inspection release begins by withdrawing the support hand, then stows the object. The owning client keeps the extended inspection private. On other clients, an awarded file or battery moves toward the collecting hand over the original pickup interval. Missing confirmation leaves the item on its support. Reduced motion skips the remote carry.

Full allocates one shadow map per remote seat, at 384 px with two or three players and 256 px with four to six. Lite uses one 160 px map. The current lamp has a 0.65 m selection margin to avoid rapid swaps. Intensity falls off from 8 to 12 m. A clear path is checked against shared walls, doors and furniture. No player receives an extra inventory item or additional state from this effect.

## Remote play and service controls in 0.9.7

Both views stow the torch while assisting, vaulting, crawling, prone, hidden, captured, on CCTV or out of play. During these states lamp simulation suspends the drain. The observer uses the active camera position for visibility. A second check runs from the animated shoulder to the projected lens after the working arm reaches. The lamp retracts if it would cross a solid footprint. If its origin is still blocked, the beam is suppressed. Distance and visibility are conservative horizontal tests. The light is a shadowed projection on surfaces. The game does not render volumetric shafts.

An open door folds flat against the wall. Use Close door to press the spring return on your side of the jamb. The panel starts moving after the press and still stops when obstructed. A touch halfway through a swing can reverse it.

One player at a time can take the telephone. A 2.6 s gesture lifts the handset after 0.32 s, supplies the private text clue after 0.75 s and seats it again at 2.28 s. Leaving range, turning away, sprinting or losing control cancels the gesture. The line tone is local. Players in earshot can hear the handset.

Use an eligible station while facing it. Buttons commit after 0.31 s, the generator after 0.45 s. The lift or powered CCTV switch applies at 0.56 s. Times round to the next simulation tick. Power cuts remove live camera access. The radio still requires three records. The server checks ownership and power when applying effects.

## Contact rules in 0.9.8

Use begins one 0.85 s attempt. Investigators can help a visible captive and the Silencer can reach for a visible investigator. Start within 1.50 m, roughly facing the target. Each simulation tick rechecks eligibility, sight, facing and a slightly wider 1.66 m reach. A second helper cannot claim the same partner during the windup. Capture takes effect after 0.32 s and rescue after 0.40 s. The drop or rise takes about half a second. Reduced motion removes the local camera glide. Rescue starts the existing 20-second injury period. No player earns a capture just by sending a packet.

A hiding spot is reserved when Use is accepted. Entry and exit take 0.80 s for a wardrobe or 1.00 s for a bed. The lamp stows, movement pauses and other actions are locked during transit. The observer sees the body until entry finishes. The spot stays unavailable to a second entrant during exit. A Silencer can Search within 1.53 m with line of sight. The occupant is checked 0.30 s after the start, on the following server tick. Leaving reach cancels the search. Finding a target reverses entry and applies capture.

Ground movement keeps centres 0.60 m apart. Glancing movement continues along the tangent, while straight contact stops forward travel. Retreat or sidestep to separate. Captives remain solid. Fully concealed players and escapees leave the lane clear. Vault landing reservations still apply. A lift tries the intended exit first and checks nearby clear points within 1.36 m before refusing a blocked transfer.

Remote actors use an 85 ms presentation buffer. A new reach, contact, search or change of hiding direction must not blend with the preceding phase. Local prediction replays up to four 40 ms movement inputs. The server owns action results and uses the positions at the time it processes them. There is no rewind for late inputs.

## North wing in 0.10.0

The ground floor extends 12 m north, from Z −10 to −22 across a 28 m width. Nine permanent openings are 2 m wide before trim. Two lead from Room 101 and Security to North Arcade. Four open into the rooms north of the runner. Three more connect those rooms to one another. No Use press is needed. The west door at 105 stays sealed. The former east staff door opens in 0.13. Each original guest room has a wardrobe and a bed. In 0.12 the north beds also became hiding spots. New furniture blocks walking and the horizontal sight check.

The floor plan is available from the home lobby. It shows permanent doors, passages, record sites, hiding places, lifts, generator, radio and exits. Its static labels never expose remote positions. Both lifts return to reception. Match length, role assignments, awards and majority rules are unchanged.

## Staff passage and gallery power

Either role can use either shutter button. Stand on the panel side within 1.28 m, look toward it and press Use. Reach, facing and visibility must still hold 310 ms into the gesture. A second attempt cannot queue another closure. The eight-second window starts at contact and includes the 750 ms descent. An occupant keeps the opening clear while the timer continues. Leaning against a closed shutter cannot trigger this hold. The rising shutter takes 590 ms. The control resets 18 seconds after contact. A power cut cancels the closure and raises the shutter.

The gallery switch dims local fixtures for 15 seconds. Another press restores them early. This circuit leaves the generator, CCTV and player torches available. During a hotel blackout the switches report loss of power. The server owns the timers, collision and sight checks. The desk vault, front door and North Arcade provide alternatives to waiting.

## Guest rooms

Either role can search a dresser within 1.53 m while facing its handle. Recheck sight and range at contact after 250 ms. The first valid player opens the shared drawer and reads the route hint. Another attempt can start when the tray closes. Nothing is added to the record counter. The drawer returns after 2.7 seconds.

All four beds accept one occupant each. The exit side controls the direction of the observer animation and concealed camera. Room 104 uses the opposite orientation. The torch goes out on entry. The Silencer can interrupt an occupied hiding place with a search. A teammate can rescue after the exit animation. Existing injured movement rules apply.

## Service controls

An investigator can watch the linen passage from the switching rack. Silencers cannot use this feed. The rack checks orientation and sight at a range below 1.31 m. The switch commits after 310 ms and the view opens after 560 ms. Leave with Use. The player remains in Security. Losing power drops the feed.

Either role can operate the centre washer and extractor. Starting or stopping one requires an uninterrupted reach to its switch. Its timer is shared across the room. A power failure ends both timers. The sound engine emits one pulse per half second and attenuates it through obstacles. Players within 14 m receive a timed sound caption. Reduced motion keeps the coloured indicators and skips motor rotation. The machines change no objective or score.

## Basement and lift traffic

Each lift tries two rows with three positions per row. The column spacing is 1.24 m and the row spacing is 1.12 m. Each candidate must be visible from the landing and clear of scenery and occupied space. If none works, reuse the short radial search. If that fails, leave the player at the origin and display Landing blocked. The collision radius and the 0.60 m minimum player separation are unchanged.

Each steel locker allows a single occupant. A Silencer can search it during an outage. Entry stows the torch. Exit reserves a clear position and uses the same short slide as the guest wardrobes. The generator and lift controls retain their existing interactions.

## Final approach

Transmission starts a shared 1.35 second gate animation. The match advances gateAge during normal simulation, including untimed practice. Reduced motion shows the final position immediately and suppresses ripple rings and lightning. Transmission unlocks both exits immediately. Within 1.75 m of a visible exit an active investigator can use Escape. With a rescue target nearby, Escape wins when the gate alignment exceeds 0.88 and beats the teammate alignment by more than 0.08. Otherwise Rescue wins. Alignment is the horizontal view dot product. Movement stops at the marked threshold. Players cannot enter the scenery beyond it.

## Rescue and floor isolation

At rescue contact the server starts a one-second recovery timer. During that interval direct capture cannot start. A search of an occupied hiding place still works. Injury, reduced speed, light stow and the 20-second injury timer are unchanged. Scene actors, observer lights, sound cues and footsteps use the active level. A gate motor can be heard within 12 m and the latch within 10 m. Closed sight lines attenuate these cues.

## Browser startup

The browser host sends start and prepare together. The server allocates roles, resets all inputs and issues an opaque round identifier. Each socket acknowledges its own loaded role with that identifier. Duplicates count once. While waiting, snapshots include ready count, round and countdown seconds. Early input is ignored. The 75-tick countdown freezes when a seat is disconnected. If a client has yet to acknowledge at 90 seconds the round ends in the lobby. Resume retains seat identity and readiness. Older simulation clients that omit prepare retain immediate starts.

The local view waits for bound hands, occupied remote models and a hidden first render. A player cannot enter a live round through the loading screen. The local torso still streams on looking down. A missing requested asset reports a load failure and leaves the Leave control available.

## Role assignment

The room shuffles the current occupants and rotates the resulting order one slot per game. Every occupant sees each available role and starting position once per complete cycle. The first seat is the Silencer. A new cycle avoids an immediate repeat for that seat. A true roster change resets the rotation. A resumed socket keeps its seat. A preparation timeout restores the assignment for a retry. The server starts pitch at zero before receiving aim. Timing and movement rules are unchanged.

## Doorway presentation

A projected remote flashlight requires sight to both the carrier and the beam origin. When a buffered position would put a remote player inside a live swinging panel, the display uses the current clear position and keeps the interpolated aim. The server retains ownership of door movement, captures and interaction permissions.

Five parallel sound paths sample the center and offsets of 13 and 28 cm to either side. Their weighted clearance controls the remote footstep level, the low-pass cutoff from 550 to 6,200 Hz and the proximity pulse. The chase score still requires direct sight. Cover, other floors and the 15 metre footstep limit retain their existing rules.

## Hinged door contact

The server reserves a hinged door on use. The initial 31% of the action is the approach. Leaving the 1.7 metre interaction radius, starting a vault, being captured or losing the gesture before grip cancels the attempt. The operator can reverse at grip. Other players wait until 46% of the swing timer has elapsed or the sweep stalls. The close control remains unavailable when someone occupies the threshold. A body in the path of the moving panel pauses the sweep until clear.

The first-person wrist follows the projected line between the pivot and the grip point. The spring return on the jamb uses the index finger. The flashlight clearance calculation samples a moving panel at 10 ms intervals up to 80 ms ahead. These samples affect the pose only.

## Observing door interactions

A teammate sees a hinged door and the associated reach on the same received snapshot. Walking and unrelated actions retain normal interpolation. The operator braces toward the original anchor while the fingers follow the moving handle. As the lever moves 85 to 270 mm horizontally from the original grip, the fingers uncurl. The torch draws toward the chest during the reach. A stalled door still allows the normal timed release. No server interaction or collision rule depends on these visual adjustments.

## Watching pickups

Record and battery gestures use the same received packet as the item award. The server rechecks the chosen item when Use executes and checks eligibility until contact, 40 percent of the way through a 0.82 second action. The observer reaches to the world target, lifts the awarded object clear and brings it to a hip relative to the moving character. The battery uses a tighter curl. The item scales down during the last part of stowing. Reduced motion continues to omit the carried world mesh. Player movement retains its interpolation buffer.

## Watching a capture or rescue

The server rechecks the intended partner before accepting Use. Only one uncommitted gesture can reserve the target. Turning away, losing sight or leaving range before contact interrupts the action. Contact remains at 320 ms for capture and 400 ms for rescue. The observer uses the current received action timer alongside the target reaction. The camera and walking positions retain their existing smoothing.

When both rigs are visible to an observer, pose the target first. Use the midpoint between the upper arms to locate the near side of the shoulders. Separate the two grip points by 334 mm along the lateral axis of approach. Bend the knees and step toward that target on the rendered character only. If the target is local or its rig is unavailable, use the existing shared aim point. Hide the helper’s torch and clear the lens emission for the entire action. Normal light eligibility resumes on cancellation or completion.

## Watching hiding and searches

Recheck the chosen hiding spot when Use executes. A second stale offer cannot reserve an occupied spot. The Silencer can still search the spot. The server confirms the search at the first simulation step reaching 300 ms. Leaving range or losing sight before contact interrupts the search. A successful wardrobe or locker search renews the open interval starting at the current panel position.

The observer uses the most recent cover and search timing alongside the panel. The character’s captured kneel blends in during the final part of the exit. This prevents a second downward rotation while crawling. For a bed search the Silencer bends toward the low target and brings the torch closer. After contact the reaching arm withdraws before the occupant crosses the opening.

## Vaulting from a teammate’s viewpoint

The observer uses a world-space target for each hand on the 1.177 m Reception counter or 1.133 m Kitchen island. A fixed pair of targets is calculated from takeoff and destination. At Reception allow for the raised ledger and shift the hand away from the bell. Both legs tuck while the torso folds. As the character settles after a stationary landing, compensate for the lowering pelvis at the ankles. A moving landing uses the existing stride solver. Use the last grounded torch state until the buffered takeoff becomes visible. The original game timing, stamina cost, landing reservations and camera remain intact.

## First-person vaults · 0.16.16

Both hands follow the shared counter targets. Stow the flashlight while braced and restore the requested light state on landing without playing a manual switch press. Limit the standard rise to 49 cm and landing dip to 5.2 cm. Reduced motion keeps a 35 cm rise and removes added pitch and landing dip. Camera offsets never change player input or the server path.

## Hiding and searching · 0.16.17

Stow the torch within the first fifth of a hide. Restore requested light only after a free exit. During bed entry and exit, both hands brace on the floor while the camera is low. The Silencer dips to inspect the opening and reaches toward the front rail. Keep the local standing torso clear of the lowered view. Cancel the dip on interruption and skip it in reduced motion. The existing server controls discovery, occupancy and capture.

## First-person capture and rescue · 0.16.18

The server resolves a capture at 320 ms and a rescue at 400 ms. Use the animated partner’s shoulders to guide the local grip. The receiver uses an eye-height estimate for the approaching hands. Blend out the helper’s bend after interruption. Reduced motion removes added pitch and bend. Automatic flashlight recovery must leave the switch alone.

## Presentation preferences · 0.16.31

Input devices share the same movement and interaction commands. The first standard controller requires neutral input after connection or a menu interruption. Touch slot changes preserve the action set. Frame limits apply only to world draws. The room light budget and shadow filter are fixed on scene creation. Exposure and dust settings update during play. Local preferences never override shared objective or movement rules. See SETTINGS.md for ranges.
