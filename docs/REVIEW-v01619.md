# NOIR 0.16.19 · Movement after rescue

[Comparison still](../previews/Injury-v01619.jpg) · [Video](../previews/Injury-v01619.mp4) · [Previous review](REVIEW-v01618.md)

During the 20-second injury period, hold C or Low to go prone. Move to crawl at 0.82 m/s. The first-person arms now alternate with distance travelled. Stopping settles both hands on the floor. Reduced motion keeps the hands steady. The lamp stays stowed until the player rises. The switch setting survives the transition.

For a teammate, the wrists follow alternating targets and the knees bend under the body. The head resumes following flashlight aim once the prone blend falls below 10%. The earlier exact-zero check could suppress this indefinitely. The included comparison was recorded before the final gaze correction.

## Reproduction and limits

Run npm ci, npm test and npm run build. Use npm run test:browser with Playwright Chromium installed. For a scripted replay, start npm run dev and run SAMPLE=1 node tools/injury.js in another terminal. Set FRAMES to a fresh folder and use QUALITY=full, PORTRAIT=1 or REDUCED=1 for other views.

The pose test checks 9,600 joint heights across five investigator rigs, two quality tiers, two sides and 60 time steps. The lowest joint was 11.5 mm above the floor. These samples do not measure skin penetration, exact fingertip contact or slipping during turns. See reports/v01619 for the release checks. Real-device performance and human multiplayer sessions remain unverified.
