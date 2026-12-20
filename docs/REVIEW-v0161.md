# NOIR 0.16.1 · First playable frame

Startup captures · [Device protocol](DEVICE.md) · [Previous review](REVIEW-v016.md)

## Result

The previous release could draw the world before the asynchronous first-person hand loader finished. The browser now prepares the rig and renders a hidden frame before showing gameplay. Full and Lite tests deliberately held the Detective download. The canvas remained hidden until the hand pass ran. A failed request left Leave usable, a new practice loaded successfully and leaving with an outstanding request discarded the stale load.

Browser hosts request a shared preparation phase. The server holds movement, interactions and the 900-second clock until every seat acknowledges and the three-second countdown finishes. Late rigs can hold the room for up to 90 seconds. Legacy simulation clients can still start immediately for regression tests.

## Multiplayer checks

- Five- and six-seat tests exercised stale acknowledgements, duplicates and early inputs. A shorter test deadline exercised the timeout path.
- One Chromium player and five WebSocket clients held the last acknowledgement at 5/6. The clock stayed at 900 seconds. The countdown then ran and the local Hacker hand rig matched the server role.
- A two-browser journey covered invite, start, dropped socket, restored seat, flashlight, movement and Leave. Four scripted complete rounds covered both exits with and without a capture.
- Six simulated clients used injected round-trip delays of 0, 80, 160 and 240 ms. Torch agreement took 40, 136, 234 and 274 ms respectively in this run. Each test included readiness, movement, vault, contact and lamp stow. These are single loopback runs with artificial delay, not measurements of internet service.

## Production transfer checks

The Node server compresses scripts, styles and GLBs on demand and shares a cached result for each requested file. Restart the process after replacing a build. Clients can request uncompressed bytes and range requests use the original files. The byte comparison verified identical decoded hashes on 34 files.

| File group | Files | Original bytes | Gzip bytes | Saved |
| --- | ---: | ---: | ---: | ---: |
| JavaScript and CSS | 10 | 1,127,530 | 372,807 | 66.9% |
| Full hands | 6 | 7,145,240 | 4,970,541 | 30.4% |
| Lite hands | 6 | 2,941,696 | 2,216,287 | 24.7% |
| Full characters | 6 | 21,777,184 | 15,421,924 | 29.2% |
| Lite characters | 6 | 10,583,496 | 6,048,442 | 42.9% |

These are totals by file group. An individual player requests a subset. Compression reduces network bytes. It does not reduce decoded mesh or GPU memory. The large Three.js bundle warning remains.

## Verification and limits

The clean installation built and passed 220 Node tests. Eight distinct Chromium scenarios covered startup, recovery, touch operation, room reconnect and exit drills. See the [reports](../reports/) for logs and the [visual checks](VISUALS.md) for reproduction commands. The recorded preparation times include a deliberate request hold and exclude part of browser startup. Do not treat them as a load-time benchmark.

Chromium used software WebGL and an emulated phone viewport. Human multiplayer balance, sustained physical phone performance and a remote network still need verification. The torso continues to stream separately when looking down. Initial preparation can take longer because the game waits for the cast and first render.
