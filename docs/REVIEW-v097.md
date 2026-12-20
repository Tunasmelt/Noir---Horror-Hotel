# NOIR 0.9.7 · Multiplayer interaction review

Start with the observer sheet. The same five players have their lights on in the top row. Full shows five pools on the carpet. Lite keeps all five lenses and one nearby pool. The next row shows the guest room door blocking the beam, then admitting it. The remaining rows show shared controls from another seat.

## What was wrong and what changed

| Player-visible issue | Fix | Evidence |
| --- | --- | --- |
| Only one teammate illuminated the floor in Full. Other torches were lens-only on Lite. | Full allocates up to five shadowed beams. Lite uses one 160 px shadow map for remote lights. Selection uses the camera, distance, visibility and a small margin to limit flicker. | Both modes stepped from zero to five lamps and back to zero. Lit lenses and assigned beams were checked separately. |
| A light could appear to come through a wall or from a stowed hand. | Owner and observer check the same stow states. The animated right shoulder drives the lamp. A secondary clearance check retracts the torch as the character leans. | Empty, hidden, prone, captured, escaped, CCTV, off and low-charge scenes. The door test produced zero remote beams when closed and one when open. |
| Several free hands stopped well short. The generator and drawer samples initially missed by roughly 31 cm and 70 cm. | A standing player now steps in, lowers the hips, turns the shoulder and aims the wrist. The support arm comes forward for assistance. | In 11 standing control poses on six rigs in both tiers the largest sampled joint-to-target distance rounded to 15 mm, the allowance used for a pointing fingertip. The two pickup poses tested clearance after the award. |
| The handle could be metres away after a door folded against a wall. | Opening still rotates the lever. Closing presses a spring release on the near jamb. An obstructed panel waits for clearance. | Both sides, reversal, obstruction and the observer view. |
| The desk phone never left its cradle. Several controls acted on the initial keypress. | One receiver moves with a curved cord. The gauge, lever, button, lift, camera and radio change at defined moments. Wardrobes have solid fronts with real gaps. | Service views and paired views. Earlier release on the left, 0.9.7 on the right. |

## How it was checked

- **Simulation and rigs** ran 133 tests, including the 18 focused tests in reports/field-v097.txt. The service tests cover exclusive access, losing range, capture, power changes, duplicate inputs, positional cues and wardrobe sight lines.
- **Local room** used six WebSocket clients against the server. Four patterns varied the switches and angles of every seat. The extended route covered sprint, vault, bell, handset, kitchen door, cupboard, timer, lift, generator check, capture, wardrobe, record, rescue, injured posture and battery transfer. Run the server with npm start and in another terminal run NOIR_EXTENDED=1 npm run test:rooms. The six sockets exercise server state. They do not draw the game.
- **Browser** tests cover solo practice, private rooms, reconnection, remote turning and light state, touch emulation, objects, item holds and station use. See reports/browser-tests.txt in the React package for results.
- **Rendered inspection** used 35 repeatable observer scenes per graphics mode. The log in reports/observer-v097.txt includes the remote owner IDs, active lenses, beam origin error in millimetres and selected joint distances. A separate 96-frame sequence opens the demonstration. These shots use scripted actors and a fixed camera in the real browser renderer.
- **Assets** passed glTF validation on 46 files with zero errors and zero warnings. Six editable rigs have eight clips apiece. The separate model pack has 40 GLBs. The React project supplies six additional base characters. The hotel survey counted 2,940 mesh instances. The catalogue check covered 14 reusable props and 31 placements.

## Remaining limitations

The actor check samples bones at standing height. It cannot prove that every skinned finger, cuff, shoulder or bent knee clears every surface. A reach can still fall short from a distant, crouched or oblique approach. Doors and furniture use conservative horizontal visibility checks. Some low obstacles can suppress light even when the lens is above them. A capture or hide changes game state immediately. The observer may see an abrupt transition and does not see a continuous climb into a wardrobe or under a bed. Turning a held document during extended inspection remains private. The phone clue is text with an audible line tone.

The cast retains the existing stylized meshes. The film is a scripted review with a separate sound mix. Headless Chromium ran with software graphics. Physical phone heat, frame pacing on a mobile GPU, WAN latency and a full round with six humans are still unverified. The build emits a size warning for the Three.js bundle. This is a private playtest build with no public deployment.

See [reference clips](REFERENCES.md), [capture commands](VISUALS.md) and [device route](DEVICE.md).
