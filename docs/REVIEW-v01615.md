# 0.16.15 · Vaulting at Reception and in the Kitchen

Detective crossing two counters

## Player experience

The previous observer saw the Detective float over the counter with both hands in the air. The hat passed into the Reception ceiling fixture. The lamp went dark while the character still appeared to be standing at the desk.

The torso now folds over a pair of fixed hand targets. The knees separate during takeoff, the boots tuck above the counter and the legs extend on the far side. On a stationary landing the ankles stay near floor height as the hips absorb the impact. I moved the green banker's lamp 36 cm toward the left end of Reception to make room at the edge of the lane. The ledger, bell and telephone stay in place. This pass changes the third-person animation. The first-person camera and play rules remain as before.

## Matched Lite replay

The silent 13.6-second video shows the same two 640 × 360 views at scripted speed, then repeats at quarter speed. Each sequence is sampled at 40 ms intervals. The Detective uses the standard vault at Reception and a running vault in the Kitchen. The clock measures simulation time. Actual rendering speed depends on the device.

| Measurement | 0.16.14 | 0.16.15 |
| --- | ---: | ---: |
| Peak head joint height at Reception | 2.619 m | 2.206 m |
| Peak head joint height in the Kitchen | 2.628 m | 2.163 m |
| Samples per vault with a visible but prematurely dark flashlight | 3 | 0 |
| Lowest ankle joint after the Reception crossing, frames 25 to 33 | 12 mm | 104 mm |

## Verification

The rig test exercises 288 paths across six roles, both quality tiers, both counters, both directions, two speeds and three approach gaps. The greatest middle finger joint distance from its intended point was 17.1 mm rounded up. Measurements cover six samples between 27.5 and 40 percent of each action. The greatest head joint height across these paths was 2.331 m rounded up.

For short running approaches the test sampled every third footwear vertex at each step. Among 273,839 vertex samples over the counter footprint, the smallest vertical clearance above the base surface was 89 mm. This measure excludes the props on the desk. The checks cover the central lane. They do not guarantee skin contact or exclude all clipping at the sides, between samples or against loose clothing and small objects.

Six WebSocket clients on loopback saw the same blocked attempt with the Silencer standing 54 cm from the destination. The runner stayed on the near side until a fresh request after the Silencer moved away. A single landing, capture and lamp stow followed. This passed at 0, 80, 160 and 240 ms injected round-trip delay. The five- and six-seat pursuit routes also completed. The separate stress test used 44 scripted clients across eight rooms. Physical devices, public internet matches and human assessments remain open.

## Reproduction

From a clean extraction run npm ci, npm run build and npm test. Run node tests/latency.js for the denied landing and retry. With npm run dev active, use node tools/observer-vault.js with separate FRAMES directories for QUALITY=lite and QUALITY=full. Set NOIR_URL and CHROMIUM_PATH if needed. Use BASELINE=1 only with the previous server. Timelines in reports/vault-v01615 use metres and normalized vault progress. The second scene starts at frame 034. Chromium used software WebGL.

A clean production build passed 272 automated tests and four targeted browser checks. The latter covered a two-player reconnect, touch controls, chase and vault practice, and capture and rescue practice. Both quality tiers passed the replay checks. See reports/browser-v01615.txt and reports/clean-extraction-v01615.txt.
