# NOIR 0.16.16 · First-person vaults

At Reception the left hand used to reach past the ledger while the right held a dark flashlight. Both hands now brace against shared counter targets. The torch lowers at launch, returns during descent and respects its previous setting at landing. Automatic recovery no longer animates the switch. Test a walking crossing here and a running crossing in the Kitchen.

Before and after · Replay · [Previous review](REVIEW-v01615.md)

## Camera and contact

The camera rises 49 cm instead of 71 cm. The landing dip falls from 9.2 to 5.2 cm. The camera tips down up to 14.6 degrees and tapers this motion when looking down. Reduced motion retains its 35 cm rise with no added pitch or landing dip. Player look input and server movement stay unchanged.

Across six rigs, the middle-finger reference joints landed within one pixel of their projected targets in 2,544 visible samples. These checks cover Full and Lite, both directions, three viewing angles, multiple contact phases, both motion settings and landscape and portrait projections. The measurement describes screen alignment. Individual fingertips can still appear to float or intersect the surface. Portrait framing can crop the wrists.

## Verification

- Clean installation and production build succeeded. All 274 unit tests and five targeted production browser tests passed. The browser checks cover touch navigation, chase and vault practice, battery pickup, record inspection and portrait battery use.
- Chromium software rendering produced 64 frames per configuration across five current runs and two previous-version runs. Each replay advances the simulation by 40 ms per frame. These are scripted views with a fixed starting pitch. Device performance, grip comfort and human multiplayer sessions remain unverified.
- Six simulated players checked room synchronization. A separate 18-second run exercised 44 clients in eight rooms. Five- and six-player pursuit routes and the hotel placement checks also ran.
- Initial latency runs intermittently timed out on the occupied landing acknowledgement. The delay simulator now enforces WebSocket order through a single pending queue per direction. The room server and timeout thresholds are unchanged. Two reruns passed at 0, 80, 160 and 240 ms injected round-trip delay, including occupied landing rejection and a successful retry.

## Reproduce

Run npm ci, npm run build and npm test. With Chromium available, launch npm run dev and run node tools/first-vault.js in another shell. Choose a separate FRAMES directory per run. Set QUALITY=full for Full, PORTRAIT=1 for the phone viewport or REDUCED=1 for reduced motion. Set NOIR_URL and CHROMIUM_PATH for custom paths. Use BASELINE=1 only against a running 0.16.15 build. Replay timelines and sampled frames are under reports/first-vault-v01616. Run node tests/latency.js for the delay checks.
