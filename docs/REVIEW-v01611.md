# 0.16.11 · Watching a teammate open the Kitchen

Remote grip and release

## What changed

A remote reach could initially use the current gesture, then rewind when enough older packets arrived to interpolate it. The lever and door continued moving on the latest packet. The observer now takes the door gesture from that same packet. Movement retains the existing interpolation buffer. This removes the additional animation offset after receipt. It cannot remove network transit time or reconstruct missed frames.

The lead shoe now steps toward the initial contact position. The torso braces there while the free hand follows the lever. The fingers uncurl as the handle moves out of reach, and the opposite arm tucks the flashlight. The server, first-person controls, collision and capture rules are unchanged.

## Matched Detective replay

The silent video shows two 640 × 360 Lite views with identical camera and controls, first at scripted speed and then at quarter speed. It covers a lever opening and a jamb button press from a second player’s viewpoint. The 48 frames advance by 40 ms and use the client snapshot buffer. These timings do not measure browser frame rate.

| Kitchen sample | 0.16.10 | 0.16.11 |
| --- | ---: | ---: |
| Extra gesture delay at frame 11 | 85 ms | 0 ms |
| Middle finger joint to lever at frame 11 | 65 mm | 11 mm |
| Lead ankle displacement at frame 14 | 466 mm | 55 mm |

Frame 11 is 280 ms after input. Frame 14 is during release. The replay records distances even after release when the hand should be separating from the panel. The returning button is sampled at frame 34. Both new graphics modes produced an 11 mm opening gap and a 15 mm return gap. The flashlight origin passed the obstruction check throughout both runs.

## Rig and room checks

The automated rig sweep sampled six roles, two quality tiers, all four hinged doors, both sides and both actions at 280 ms. Across 192 contacts the largest reference-joint distances were 12.03 mm at the lever and 15 mm at the return. Maximum displacement from the starting ankle positions was 4.68 mm or less for the rear ankle and 149 mm or less for the lead ankle. All 4,128 sampled lamp origins were clear. These are bone and origin checks at fixed approach marks. They do not prove skin contact, sole contact or clearance of the entire barrel from every angle.

Two local WebSocket rooms used five and six scripted seats. A passive observer received ordered copies with 40 or 120 ms of added one-way delay and up to 12 ms of jitter. All 68 sampled gestures matched the received target and remaining time. The drivers used normal loopback timing. Both rooms handled competing inputs, stopped the door at a player, allowed opposite crossings and closed after the path cleared.

A clean install passed 258 unit tests. The stress check used 44 simulated clients in eight rooms. Chromium used software WebGL. Physical device rendering, human reaction times and real internet sessions remain unverified.

## Reproduction

Run npm ci and npm test, then node tests/lever-room.js. Start npm run dev. Run node tools/observer-door.js with separate FRAMES folders for QUALITY=lite and QUALITY=full. Add BLOCK=1 for a stalled panel and reversal. Set NOIR_URL and CHROMIUM_PATH as needed. The old server produces its baseline frames before failing the new pose assertions. The saved JSON records use metres for ankle coordinates, millimetres for joint gaps and milliseconds for the additional gesture delay.

The blocked replay paused with a third player in the sweep and reversed continuously. Four production browser journeys passed, covering a two-tab reconnect and remote controls, chase and vault, staff shutter operation and two-way Kitchen traversal.
