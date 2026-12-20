# NOIR 0.16.17 · Hide and search

Room 102 comparison · 30-second replay · [Previous review](REVIEW-v01616.md)

In the previous build the unlit flashlight stayed in frame during entry. The investigator reached into empty space above the rug. The Silencer searched from standing height with the mattress blocking the gap.

The torch now drops before the turn. Automatic recovery skips the switch press. The investigator turns before sliding under the bed and braces with both hands. Looking beyond the hidden view limit no longer reverses the turn at that boundary. During discovery the investigator returns to the captured pose with the lamp off. A free exit restores the requested light.

The Silencer reaches toward the front rail and lowers the eye to 20.2 cm. The local standing torso is hidden during that dip to avoid seeing inside the coat. Interrupted searches release the camera offset within 220 ms. Reduced motion skips the dip and the animated floor brace. The server still decides search success at the same time. The lowered view can reveal the gap before the result.

## Verification

- A clean install, production build, 278 unit tests and four targeted Playwright journeys passed. Browser checks covered the wardrobe, capture and rescue practice, both north beds and both basement lockers.
- All 576 visible middle-finger joint samples aligned within one pixel of their projected floor targets. Tests included six rigs, both quality tiers, four beds, three poses and landscape and portrait projections. This checks alignment at the selected joints. It cannot rule out fingertip penetration or wrist cropping.
- The six-client loopback test confirmed that the Room 102 hiding event and loss of light reached every seat. Separate checks passed with injected round-trip delays through 240 ms and 44 simulated clients across eight rooms. The hotel tool verified 37 placements and 14 props.
- The comparison uses two scripted 200-frame Lite runs with 50 ms simulation steps. Wardrobe entry and exit, bed entry and exit, a wardrobe search, bed discovery and a bed search use separate setups. The scenes use local simulation and the multiplayer renderer. The clip shows the WebGL canvas without interface overlays. Additional checks sampled portrait with and without reduced motion and Full desktop searches. Software Chromium and viewport emulation leave physical-device performance, camera comfort and human sessions unverified.

## Reproduction

Run npm ci, npm run build and npm test. With Chromium installed, run npm run dev and then node tools/first-cover.js in another terminal. Set FRAMES for each output directory. Use SAMPLE=1 for selected frames or SAMPLE=search for search poses only. Set QUALITY=full, PORTRAIT=1 or REDUCED=1 for the alternative runs. NOIR_URL and CHROMIUM_PATH override the defaults. See reports/first-cover-v01617 for timelines and selected frames.
