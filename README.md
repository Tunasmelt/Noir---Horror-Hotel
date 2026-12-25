# NOIR · The Hollow Hotel

**0.16.39 · React 19, Vite, Three.js and Node.js**

One Silencer hunts a team of investigators through the Hollow Hotel. Find three records, transmit from the rooftop and get a majority out through the courtyard before the clock runs down.

![NOIR lobby with the Silencer in the hotel corridor](previews/v01639/lobby.jpg)

## Watch gameplay

| [Investigator · Kitchen pursuit](https://github.com/Tunasmelt/Noir---Horror-Hotel/raw/refs/heads/main/previews/v01639/investigator.mp4) | [Silencer · Reception patrol](https://github.com/Tunasmelt/Noir---Horror-Hotel/raw/refs/heads/main/previews/v01639/silencer.mp4) |
| --- | --- |
| [![The Silencer approaches the kitchen doorway](previews/v01639/pursuit.jpg)](previews/v01639/investigator.mp4) | [![First-person view behind the reception desk](previews/v01639/reception.jpg)](previews/v01639/silencer.mp4) |

Both silent clips show the 0.16.39 production build running in Chromium with five Hard bots. [Kitchen screenshot](previews/v01639/kitchen.jpg) · [Private room](previews/v01639/room.jpg) · [Phone layout](previews/v01639/mobile.jpg) · [Recording and test notes](docs/CAPTURE.md)

[Bot controls](docs/BOTS.md) · [Private server](docs/SERVER.md) · [Administration](docs/ADMIN.md)

## Run from source

With Node 22.12 or newer, run `npm ci`, `npm run build` and `npm start`. Open http://localhost:3000 on the host computer.

## Play the bundled game

Extract the ZIP. From this folder run `node play.mjs` with Node 22.12+ or launch Start-NOIR.cmd on Windows. Open http://localhost:3000. See [START.txt](START.txt) for phone joins, controls and objectives. The bundled game runs without npm installation. The host must remain running for other devices to play.

## Playtest 0.16.39 · Hotel awareness and fair play

The Silencer investigates sound cues. Investigators choose escape lanes under pursuit and can switch courtyard gates. Multiplayer adds rolling input checks and a restricted view of concealed investigators. The lobby now shows human and AI occupancy. [Release review](docs/REVIEW.md) · [Anti-cheat scope](docs/FAIR-PLAY.md)

## Playtest 0.16.38 · Multiplayer bot fill

Create or join a private room. The host can enable **Fill empty seats with bots** and choose difficulty. At round start the server fills the six-seat roster with AI, while existing human-only rooms remain unchanged. Reconnect reservations are protected. [Bot mode](docs/BOTS.md) · [Release review](docs/REVIEW-v01638.md).

## Playtest 0.16.37 · Bots and administrator console

Choose **Play with bots** for a complete local match as the Silencer or Detective, with one to five AI players and three difficulty levels. The private server optionally exposes a separate password-protected operator console at /admin. [Bot mode](docs/BOTS.md) · [Administrator setup](docs/ADMIN.md) · [Release review](docs/REVIEW-v01637.md).

## Playtest 0.16.36 · Release qualification

Clean-install build, browser and container jobs are defined in the [qualification workflow](.github/workflows/qualification.yml). Run local scripted objective routes, six-client smoke and annotated multi-room resource tests as described in [QUALIFICATION.md](docs/QUALIFICATION.md). [Release review](docs/REVIEW-v01636.md).

## Playtest 0.16.35 · Animation continuity and contact polish

Remote action clocks no longer rewind when buffered packets catch up; cached character rigs reset on re-entry. Foot planting, tight-pose garment motion and decorative wrist arcs have been refined. [Release review](docs/REVIEW-v01635.md) · [Contact measurements](reports/v01635).

## Playtest 0.16.34 · Authenticated internet-ready hosting

Deploy the single-process game behind Caddy HTTPS/WSS with a shared private access key and session-bound reconnects, or supply your own certificate. LAN mode remains available with no access key. [Deployment instructions](docs/DEPLOY.md) · [Release review](docs/REVIEW-v01634.md) · [Release checklist](docs/RELEASE-CHECKLIST.md)

## Playtest 0.16.33 · Private multiplayer server hardening

Room and seat ceilings, origin checks, bounded upgrade and input rates, strict packet validation, idle room expiry and optional aggregate health metrics. See [server operation](docs/SERVER.md) and [release review](docs/REVIEW-v01633.md). This remains a trusted private playtest, not public production hosting.

## Playtest 0.16.32 · Round debrief and anonymous export

After a multiplayer round, the lobby displays the result, time, records, transmission, escapes, captures and rescues using the completed server snapshot. An interrupted round is not a win. Download round JSON independently of performance recording. The host can load it into [the offline group log](docs/Session.html), then choose the route and add notes. [Review](docs/REVIEW-v01632.md) · [Playtest guide](docs/PLAYTEST.md)

## Playtest 0.16.31 · Performance and controls

[Review](docs/REVIEW-v01631.md) · [Settings](docs/SETTINGS.md) · [Offline group log](docs/Session.html)

This build reduces visible geometry and lamp draw calls, adjusts arm clearance, adds controller input, configurable touch slots and advanced graphics controls.

## Playtest 0.16.30 · Settings, sound and multiplayer review

Choose Settings in the lobby or press M in a round. The mixer, input mapping and render controls are described in [Player settings](docs/SETTINGS.md). Audio files are bundled locally. [Walkthrough findings](docs/REVIEW-v01630.md) include backend, animation and graphics checks. See [audio origins](docs/AUDIO-ORIGIN.json) for credits.

## Playtest 0.16.29 · Inspection and private hosting

In Evidence practice hold E or Use, drag the file, read the clue, then release. On a phone, keep Use pressed and drag with a second finger. In Battery practice, check the charge before and after release. [Review](docs/REVIEW-v01629.md) · [Group test guide](docs/PLAYTEST.md)

For source changes run `npm ci` and `npm run portable` to regenerate the client, portable server and notices. Use `npm test` for deterministic checks. The self-contained package includes dist, play.mjs, THIRD-PARTY.txt, motion, CAST-CREDITS.md, START.txt, Start-NOIR.cmd and PLAYTEST.md.

## Develop from source

Clone this repository. Use Node.js 22.12+ and a browser with WebGL 2. In the project folder run

    npm ci
    npm run dev

Open http://localhost:3000. The same Node process serves the React client and the private room server. For production, run npm run build followed by npm start. Historical videos, stills and reports are included in the full release ZIP.

- **Objects** opens the 14-model viewer. Drag to rotate, zoom and switch models. Each entry lists rooms and whether the prop is scenery or has an interaction.
- **Solo practice → Evidence practice** puts a gold dossier in reach. Look at it and press E or tap Use. Follow the thumb on the left edge as it lifts and stows.
- **Battery practice** starts at 12% with a fresh pack. Face it and press E or Use. A pack restores 60 points, up to 100. F toggles the lamp. A full charge lasts three minutes of continuous use. Keep an eye on the percentage when the beam dims.
- **Chase trial** adds breathing, footsteps, proximity pulse and an original synthesized score. The pursuer responds to sight and sound, remembers a lost target briefly and can route around the desk. Try walking first, then retry at a sprint.

## Playtest 0.16.28 · Flashlight and support-hand exchange

In Solo practice choose Evidence practice or Battery practice. Hold E or Use until inspection opens, turn the item, toggle the flashlight if desired, then release. The right wrist lowers the lamp below the view before its support fingers approach the item. On release or a sprint interruption, the support wrist retreats from its last camera-relative pose before the lamp returns with the current switch and charge state. A tap still needs only the free hand. [Review and verification](docs/REVIEW-v01628.md)

## Playtest 0.16.27 · Interaction clearance

In Solo practice, visit Desk bell, Door practice and Evidence practice. Watch the hand approach a worktop from above, then crouch or turn near the door. A private height-aware sweep retracts a free hand or flashlight when the nearby surface limits the pose. A confirmed pickup stays in the same image position as its carry proxy fits the available space. The shared action and award rules do not change. [Review and verification](docs/REVIEW-v01627.md)

## Playtest 0.16.26 · First-person reach and stow

In Solo practice, choose Evidence practice or Battery practice. Tap E to collect, or hold E (Use on touch) to examine an awarded item and turn it before release. The private hand starts its lift on the actual award, keeps the prop at its captured camera-relative grip, and drops it below the visible frame before the fingers open. A cancelled or lost reach never creates a local item. [Review and verification](docs/REVIEW-v01626.md)

## Playtest 0.16.25 · First-person clothing

In Solo practice, choose Body practice and look down while standing, sprinting, crouching and changing direction. The private body now cuts partial seam triangles at the view boundary, hides covered underlying skin above the ankles, and adds up to 12 mm of posture-driven knee volume correction. Existing sole placement and third-person models are unchanged. [Review and verification](docs/REVIEW-v01625.md)

## Playtest 0.16.24 · Footstep audio and surface transitions

In Solo practice, enable Sound and walk along Corridor, Kitchen and Rooftop. The two shoes now sample their material at the stride crossing, with subtle left/right stereo placement, different heel/toe textures, and a separate landing impact for Space at Vault practice. Sprint and release Shift to hear exertion rise with boost and fade as stamina recovers. [Audio audition](previews/Footsteps-v01624.wav) · [Review and verification](docs/REVIEW-v01624.md)

## Playtest 0.16.23 · First-person footing

In Solo practice select Body practice and turn on the light. Look down at the shoes while walking, sprinting, side-stepping, turning and crouching. Feet hold a local contact landmark near the floor, release before the swing, and re-align when the body comes back into view. This is a private visual correction; the movement capsule and server rules are unchanged. [Review and verification](docs/REVIEW-v01623.md)

## Playtest 0.16.22 · Turning and movement transitions

In Solo practice choose Corridor and turn while walking or sprinting, then release the movement and run keys. The view model shifts its weight on changes of direction, the arms settle on stopping, and the lamp follows turn input consistently across render rates. The camera aim itself remains directly controlled. Try crouch-walking after a run, then repeat with reduced motion. [Review and verification](docs/REVIEW-v01622.md)

## Playtest 0.16.21 · Crouch and corner peek

Hold C to lower your stance, Q or R to peek left or right; release to return. The camera sweeps against walls and door panels, the lamp clearance follows the peek, and remote torsos bend without moving the foot anchors. Reduced motion keeps the useful peek but removes the extra camera roll. Try Corridor in Solo practice with the light on, then repeat in a private room. [Verification](docs/REVIEW-v01621.md)

## Playtest 0.16.20 · Sprint and recovery

Switch on the flashlight with F, hold Shift and W, then stop when winded. Watch the free arm and flashlight settle as stamina returns. Teammates now share the same stride-driven effort and stamina-recovery breathing; the lamp's extra swing is reduced near walls. [Rig study](previews/Sprint-v01620.mp4) · [Verification](docs/REVIEW-v01620.md)

## Playtest 0.16.19 · Movement after rescue

In Solo practice, press F to switch on the light and select Injury. Hold C and move forward with W. Look down to see both hands support your weight. Stop while holding C, then release C. The light returns if it was on before the crawl. Repeat with the light off. In a private room, try this during the 20 seconds after a rescue.

[Compare the two views](previews/Injury-v01619.mp4) · [Review and test details](docs/REVIEW-v01619.md)

## Project references

[Game specification](docs/SPEC.md) · [Structure](docs/STRUCTURE.md) · [Feature ownership](docs/FEATURES.md) · [Cast](docs/CHARACTERS.md) · [Hotel](docs/HOTEL.md) · [Review](docs/REVIEW.md) · [Agent guide](AGENTS.md)

The project includes .agents/skills, plugins and mcps as separate folders. The game runs without the optional development MCP. Its dependencies have a separate lockfile. See [local MCP setup](mcps/README.md) and [build plugins](plugins/README.md).

Fourteen scenery and pickup models

The Detective running from the Silencer in the chase replay

## Chase trial

From the extracted NOIR-React folder, use Node.js 22.12 or newer. Run `npm ci`, then `npm run dev` and open http://localhost:3000 in a WebGL 2 browser. Select **Solo practice → Chase trial**.

1. Hold **left Shift + W** to start. On touch, hold **Run** and the up arrow. The clock starts on movement. Keep the desk centred.
2. Press **Space** or tap **Vault** when prompted. Stay on course. If the landing becomes occupied, the vault is cancelled.
3. During the crossing, add **D** or the right arrow on the touch pad while keeping forward held. Reach the right-hand roof lift within eight simulation seconds. You must cross the desk for the escape to count.
4. Choose **Retry** anytime or press **E** or **Use** after the result. Your best time lasts until you leave practice. Other practice locations preserve the regular evidence count.

The solo Silencer follows the reception route using shared movement, vault and capture rules. The drill has no general hotel navigation. In private rooms a human plays the Silencer and the normal objectives apply. The replay in tools/chase-replay.js uses a fixed sequence of inputs and a separate spectator camera. The silent video shows the first-person run and a half-speed replay with timing overlays. Its frame rate does not measure device performance.

## Movement changes

| Mechanic | Behavior |
| --- | --- |
| Sprint | Investigators accelerate from 3.3 to 5.7 m/s in 0.32 seconds. Releasing Shift returns to a walk in up to 0.16 seconds. Releasing movement stops immediately. The Silencer retains the 9% speed bonus. |
| Turns | A right-angle sprint turn halves accumulated boost and curves the path. Reversing removes the boost. Walking keeps direct steering. |
| Stamina | Travelling at a sprint costs 20 points per second. Recovery starts after 0.65 seconds at 14 points per second. Empty stamina blocks sprinting and vaulting until 30%. A fully blocked sprint does not drain stamina. |
| Vault | A running approach can queue a press up to 0.28 seconds early. The simulation reserves the landing for the crossing and plays a landing sound. Reduced motion softens camera height changes. |
| Interaction | Moving door panels block movement and sight. Obstructions pause the swing until clear. Stay near evidence until the hand closes around it at about 0.33 seconds. Leaving reach or being captured before contact cancels the pickup. |

## Lighting and interactions

The Silencer approaching in the gallery

| Where | Try this | Look for |
| --- | --- | --- |
| Solo practice → Lighting test | Toggle Blackout and press F or tap Light. | A scripted Silencer walks past the ceiling lamps. Full graphics adds a shadow from a nearby lamp. Both tiers use separate contact shadows at each foot. |
| Solo practice → Door practice | Press E or tap Use. Press it again to reverse. | Watch the hand grip the lever and the panel swing on its hinge. |
| Solo practice → Evidence practice | Press E or tap Use with a record available. | A paper dossier lifts from the dresser as the fingers close. If already collected, leave and restart practice to reset progress. |
| View cast → Close-up | Select an investigator. Try Alarm, Wince, Exhale and Idle. | The brows, eyelids, mouth and jaw react and recover. The Silencer wears a rigid mask. |
| View cast → Skeleton | Compare Reach, Collect and Assist in full body view. | The free arm reaches and the support arm joins for assistance. |

These changes keep the match rules intact. The Silencer in Lighting test is a visual demonstration and cannot capture players. Switching locations removes the demonstration. Reduced motion disables the demo walk, handle twist, pickup travel and lamp flicker. Door panels keep moving to match physical collision.

NOIR cast

Open **View cast** to select a character, switch clips, drag to rotate, inspect the face with **Close-up** or overlay the articulated rig with **Skeleton**. See [CAST-REVIEW.md](CAST-REVIEW.md) for player-facing limitations and [CAST-CREDITS.md](CAST-CREDITS.md) for sources and notices.

## Inspect the character update

Six first-person hand models

1. In the lobby choose **Fast**, **Lite** or **Full** under Graphics. New players start in Fast. The browser remembers an explicit choice. Use `/?quality=fast&stats=1` for a session with the FPS counter enabled. Fast trades fine detail and dynamic shadows for smoother play. See the [measured results](reports/fast/README.md).
2. Open **View cast**, select a character and use **Close-up**. Watch Idle for several seconds. Drag to rotate and try Sprint or Limp. The five exposed faces blink, shift gaze, furrow their brows and open their jaws with exertion. The Silencer's expression stays behind the mask.
3. Use **Reach** with **Skeleton** on to inspect the arm solver. Turn off the overlay and switch between Sprint and Idle to see loose cloth, hair and accessories settle. Reduced motion suppresses the spring motion.
4. In **Solo practice**, use the second selector for the first-person hands. Try Door practice and press E, then toggle the lamp with F. Changing hands in practice changes appearance only. Multiplayer uses your assigned role.
5. To check foot contact watch a teammate walk, sprint and sneak on a straight stretch of corridor. The gallery runs in place and has no world-space foot locks. The contact report in reports/ankle-drift.txt covers all six roles.

The v0.7 video uses a scripted 20 fps timeline through the actual WebGL hotel, character and hand controllers. The interactions play in slow motion. The final portrait section uses studio lighting. The video omits the HUD and audio and does not measure real-time performance. The earlier six-character comparison still above uses a fixed hotel background.

## Run locally

Use Node.js 22.12 or newer (tested with Node 24), npm and a browser with WebGL 2 enabled. From the extracted project directory run

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). One command starts the Vite development client and the multiplayer server. Client edits refresh automatically. Restart the process after changing server code or shared rules. Opening index.html directly will skip the server and module build.

- **Solo practice** loads the hotel immediately. Try Door practice, then press E. Use F for the flashlight.
- **View cast** loads all six characters. Select a character and motion, then drag to rotate.
- **Create private room** opens a lobby. Copy the invitation into a second browser window, click **Join room**, then click **Start round** in the original window. A room supports two to six players.
- **Invite friends online** — Sign in with the private host key configured as `NOIR_ACCESS_KEY` or through its key file. Choose **Create private room → Create guest link → Copy invite link**. Send the link privately and wait for friends to press **Join room** before starting. Alternatively, send the game address and the 12-character guest pass. Friends enter the pass on the access screen. The six-character room code alone works for players who already have access.
- **Guest limits** — Each pass lasts ten minutes or five admissions. Replacing a pass keeps already admitted players connected. Guests can play in that room and use solo modes. They can sign out to switch rooms.
- **Play over Wi-Fi** by opening the host computer’s LAN address on port 3000 from both devices. Links created on localhost only work on that computer. You can also share the six-character room code.

## Build and run

```sh
npm run build
npm start
```

The archive includes a compiled dist folder. To use it as supplied, run npm ci and npm start. The production server reads PORT, defaults to 3000 and serves the client, /health and WebSocket upgrades on /room/CODE from one origin. Use a single Node process with HTTPS and WebSocket forwarding for remote play. Static hosting alone cannot run a room.

Rooms are temporary and use a shareable code. If a connection drops during a round the server pauses the clock and reserves the seat for 15 seconds after detecting the loss. During the first 90 seconds of a round, the connection checks allow up to 30 seconds of silence before declaring a timeout to accommodate initial graphics loading. A closed connection triggers the normal pause immediately. Keep the tab open. It retries automatically using a temporary credential held in memory. Reloading the page discards that credential. Selecting Leave ends the round immediately. If the grace period expires the host can start a fresh round. The game targets trusted playtests and has no individual accounts, persistent rooms or voice chat. Hosted mode requires a private access key and HTTPS, but DNS, a public host and real internet playtests must still be arranged. See [deployment](docs/DEPLOY.md) and [server operation](docs/SERVER.md).

## Other movement and multiplayer checks

1. In reception, select Blackout and press F. Turn and stop to see the lamp settle. Choose Door practice and use E to see the left hand extend.
2. Walk forward, sprint with Shift, then stop at a wall. The view responds to distance traveled. Reduced motion disables sprint zoom, bob, walking roll and flashlight lag.
3. Listen with headphones. Compare the carpet runner, the kitchen tile and the metal rooftop walkway. In a private room, walk past another player and close a door between you. The Sound button mutes steps, the flashlight switch, rain and generator noise. Some browsers require a click or key press before playback.
4. Select View cast and change rapidly between Walk, Sprint, Limp and Crawl. In multiplayer the walking and running cycles share stride timing with movement.
5. Briefly interrupt one connection in a two-player round. Keep both tabs open and reconnect within the grace period. The player should retain their position and role. The browser test forces this interruption without disconnecting the computer.

## Verification

| Command | Coverage |
| --- | --- |
| `npm test` | Simulation, movement, lighting, sound, blending, prediction and server reconnection tests |
| `npm run test:hosted` | Verified local HTTPS/WSS sessions against source and portable server (OpenSSL required) |
| `npm run test:hosted:browser` | Hosted access, invitation and sign-out browser journey (Chromium/OpenSSL required) |
| `npm run plan` | Regenerate the lobby plan from the map geometry. |
| `node tests/route-room.js` | Start an isolated loopback server and complete a five-seat arcade run and a six-seat suite run in about a minute. |
| `npm run test:latency` | Starts a temporary local server, then runs four six-seat tests with delayed inputs and snapshots. |
| `npm run test:rooms` | Start the app first in a separate terminal. Six WebSocket clients check roles, replicated sprint speed, stamina, vaults, landings and disconnects. Use the same PORT in both terminals. |
| `npx playwright install chromium` | Install the test browser once, or set CHROMIUM_PATH to an existing Chromium executable |
| `npm run test:browser` | After building, run desktop practice, gallery, two-player reconnect, chase outcomes and touch checks against an isolated server on port 3219 |
| `npm run models` | Optional. Regenerate full models, Lite models and first-person hands. Rebuild the client to copy them to dist. |

## Code map

| Location | Responsibility |
| --- | --- |
| src/main.jsx, src/useRoom.js | React lobby, invite links, live connection and room status |
| src/Play.jsx, src/Gallery.jsx | HUD, touch controls, practice settings and animated cast |
| src/engine/runtime.js, controls.js, scene.js | Canvas lifecycle, input sampling, camera, animations and resource cleanup |
| src/engine/hotel.js and area modules | Hotel geometry, lighting, rain and interactive props |
| src/engine/flashlight.js, hands.js and viewRig.js | First-person skeleton mounting, finger poses, cuffs and lamp aim |
| src/engine/face.js and surfaces.js | Eyelid shapes, gaze, jaw, hair and skin materials |
| src/engine/ik.js and secondary.js | Foot contacts, wrist targets and clothing motion |
| src/engine/quality.js | Device default and session override |
| src/engine/sound.js and blend.js | Generated Web Audio samples, spatial mixing and clip weights |
| shared/ | Collision data, movement, match rules, interactions, prediction and interpolation |
| server/ | Express, Vite middleware and authoritative 25 Hz room simulation |
| public/, motion/, tools/ | Local assets, licensed source motion and character generation |

React mounts the renderer when you enter a scene and releases it when you leave. The game loop samples snapshots directly. React receives changes to visible HUD values and lobby status. The lobby defers loading Three.js until a scene opens. Vite may flag the Three.js chunk for its uncompressed size.

## Play
In multiplayer, click the scene for mouse look, Esc to release. WASD moves, left Shift sprints, C crouches, F toggles your local flashlight. Left/right arrows turn. E performs the displayed nearby action. Each player sees the other characters in third person. Your own view remains first person. On touchscreens, drag the scene to look and hold the on-screen controls to move. Use Low for crouching or crawling.

The server draws one Silencer. Investigators start in the central gallery facing reception. Visit any three of Rooms 101 and 102, Security and Kitchen to collect three gold files. Take the right lift behind reception, transmit at the blue radio on the rooftop, and return via the same lift. Cross the gallery and leave via either courtyard gate. A strict majority must leave within 15 minutes. The Silencer wins on timeout or if no free investigators remain before that majority. Capture and rescue take effect on contact. Stay in reach and keep facing the other player. If someone leaves or fails to reconnect, the first remaining player can restart.

## Rendering and action timing

- src/engine/lighting.js manages the lamp pool, blackout state, fog, fixture glow and beam pattern. Full graphics uses six local lights plus one shadowed ceiling spotlight. Lite uses four local lights and omits the extra shadow pass. Both keep a flashlight shadow map.
- src/engine/shadow.js places floor contact from an ankle and toe, with the local rig using the measured sole lift and visual floor height. The ceiling spotlight follows the camera’s view and may fade between lamps. Only one ceiling shadow map runs at a time.
- shared/props.js and shared/gestures.js give the server and client a common timeline. Collision follows the hinge angle. Record collection commits at the grip point. Captures and rescues still commit on input. The first-person fingers are posed procedurally and can intersect the flashlight or a prop.
- tools/camera.js, tools/portrait.js and tools/reel.js provide fixed-timestep review cameras. With npm run dev running locally, use node tools/check-frame.js to render the default three views. Set CHROMIUM_PATH for an existing browser and PREFIX to an output path prefix. The default prefix is /tmp/.

## Movement practice

Use the solo area menu for these quick tests. Multiplayer uses the same actions with keyboard and mouse. Only Chase trial has an active opponent and a time limit. Drag to look around. The location selector keeps your files. Leave and re-enter practice to reset.

| Mechanic | Controls and behavior |
|---|---|
| First-person view | F or Light toggles the brass flashlight. Hand motion and the thumb press are procedural. |
| Gait | Walk, hold Shift to sprint, or hold C to crouch. Device reduced-motion mode removes camera bob and roll. |
| Lean | Hold Q or R to peek. A collision sweep limits the camera and lamp near obstacles; remote torsos bend without tilting the whole model. Reduced motion removes camera roll. |
| Vault practice | Face the reception counter or kitchen island at close range and press Space or Vault. Each crossing costs 22 stamina and takes 0.74 seconds from standing or 0.56 seconds at speed. Leave the landing clear. |
| Wardrobe and Under bed | Choose either preset, then E or Use to enter and leave. Drag to look around inside. |
| Injury | Rescue applies a 20-second limp. Hold C or Low to crawl. Injured players cannot sprint or vault. Use the solo Injury button to simulate rescue and Heal to reset. |
| Online smoothing | An 85 ms history buffer interpolates remote positions and yaw. The client replays up to four pending movement updates on a copy of the local player. The server decides all actions, collisions and outcomes. |
| Door practice | E opens and closes the guest room. Interactions also trigger short reach, search, pickup or rescue gestures. |

New behavior lives in hands.js, gait.js, lean.js, vault.js, conceal.js, injury.js, snapshots.js and gestures.js in src/engine and shared. Runtime joint adjustments supplement the original six GLB clips. The server sends target points for doors, records, rescues, captures, service controls and searches. A two-bone solver moves the third-person wrist toward reachable points. First-person gestures use the projected target and a separate camera. The vault combines an arcing position with a crouch pose. Neither vaulting nor hiding is a full-body motion capture sequence. The server validates vault starts and simulates the arc. Large network delays can still cause visible corrections. Interactions wait for the server.

## Hollow Hotel field guide

| Area | What to try |
| --- | --- |
| Reception | Go behind the desk for lifts. Face the bell or phone from the front. |
| North Arcade | Follow the signs to Room 101, suites, salon, laundry and Security. The east end now leads to Laundry through the linen passage. |
| Rooms 103 and 104 | Search the dresser or hide at the foot of either bed. Use the opening on the window side to reach the next room. |
| Winter Salon and Laundry | Pass the piano or the machines to double back toward the arcade. |
| Rooms 101 and 102 | E near the wardrobe front or foot of a bed hides you. E again leaves. The Silencer can search these spots. Search dressers after collecting the file. |
| Gallery corridor | Use the brass-trimmed doors. Each pair of side rooms has an internal connection. |
| Basement | Silencer can cut power for 40 seconds, with an 80-second cooldown. Investigators can restart the generator. Short random outages also occur. |
| Kitchen | Navigate around the island to the file at the pantry counter. |
| Security | E at the monitors after collecting the file switches to a fixed live corridor camera. Leave with E. Power loss disables the feed. |
| Courtyard | Pass the fountain on either side to reach the two exits after transmission. |
| Rooftop | Use the radio between the aerials. Turn around to reach the return lift. |

The lifts transfer players between separate areas. Other players see entry and exit. A fully concealed character is hidden from view. Enable reduced motion on your device to reduce camera movement and suppress the lighting flashes.

## Characters and motion credits

The server assigns the Silencer randomly. Remaining slots receive Detective, Journalist, Hacker, Medic and Insider in order. These are visual identities with shared investigator mechanics. Server motion and travel direction drive local animation mixers. The Silencer is scaled up 15% in the viewer and game. The collision radii are unchanged.

Each GLB in public/models contains 55 weighted joints, embedded textures and six in-place animation clips. The game adds limp, crawl, lean and gestures in src/engine/actors.js. The L suffix denotes screen left in front view. Import a model into Blender to edit the deform bones or view the action tracks. A separate animator control rig with IK handles is not provided.

The game ships with ready-to-use models. Only run npm run models if you intend to overwrite them. The first regeneration installs the separate source-data package from the tools/cast lockfile, approximately 86 MB compressed. For a preinstalled source set, NOIR_DATA can point to its public/data directory. Then run npm run test:rigs and npm run build. The runtime needs no connection to an asset server.

- tools/cast/source.js and outfits.js fit the selected shape targets and clothing.
- tools/cast/rig.js rebuilds limb axes and transfers skinning influences.
- tools/cast/props.js builds role accessories.
- tools/cast/contact.js adjusts shoe placement per clip.
- tools/cast/mesh.js writes the final embedded GLB materials and textures.
- tools/retarget.js converts the recorded locomotion to the NOIR skeleton.

The two input recordings and MIT license are in motion/. Credit to Xue Bin Peng, DeepMimic (2018). Sources:
https://github.com/xbpeng/DeepMimic/blob/master/data/motions/humanoid3d_walk.txt
https://github.com/xbpeng/DeepMimic/blob/master/data/motions/humanoid3d_run.txt
https://github.com/xbpeng/DeepMimic/blob/master/LICENSE

Run `npm run variants` to derive smaller assets from the supplied full GLBs without downloading source data. The Lite generator simplifies indexed meshes and halves texture resolution on each axis. Hand exports retain the finger weights and wrist chains. They use runtime poses instead of embedded gait clips.

Run `npm run export:models` to create full-resolution artist versions in exports/editable. These contain named shape keys for eyelids, brows, alarm, wincing, exhalation, cloth and attachments. In the game the same shapes are created in memory to keep the download small. Look targets, expressions, contact locks, secondary motion and the first-person lamp remain runtime code. The GLBs are editable in a glTF-compatible application.

Run `npm run test:contacts` to reproduce the horizontal ankle study, and `npm run test:rigs` for the embedded clips' sole heights.

Keep motion/LICENSE and CAST-CREDITS.md with redistributed assets.

## Repeat the extended room check

Run npm start in the host terminal, then run the following in a second Bash terminal. The script creates a private room on the local server and joins six simulated clients.

    NOIR_EXTENDED=1 npm run test:rooms

The route checks all torch switches, door and cupboard state, timer, reception, lifts, capture, hiding, rescue, prone stow and item transfers. Use the separate renderer commands in docs/VISUALS.md for the observer view. See reports/room-test.txt for the last completed route.
