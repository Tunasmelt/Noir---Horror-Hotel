# NOIR 0.16.26 · First-person reach, carry and stow

The focus is the evidence dossier and battery pack in the local first-person view. The previous view used the raw server gesture phase to lift the item, kept following its world anchor after award, and began releasing the wrist before the object had disappeared.

## Changes

- A private presentation clock recognizes the actual award and starts the visible handoff at phase 0.40, even if the latest packet has skipped ahead. Before award the reach cannot exceed 0.39. A short post-award visual carry can finish after the server removes its gesture; only an explicitly awarded and still-owned object can be shown. Nothing writes back to the authoritative state or changes the match timer, battery amount, item availability, network protocol or observer animations.
- The hand retains the camera-relative target and source orientation at the award. A turn after transfer no longer makes the held prop chase the shelf. If the first award has neither a valid contact nor a recorded approach, the view omits the copy rather than inventing a target.
- The inspection hold grows into the carry pose without skipping the lift. Release continues to stow, and the fingers remain on the visible edge until the item is below the viewport. A cancelled reach returns from its last wrist and grip pose. Vault, cover, capture, leaving, CCTV, sprint, role change, large position cut and inventory rollback retire the private pickup. No new downloaded assets.

## Verification

Three phase rates (30/60/120 Hz), late awards, prediction rewinds, competing awards, inspection expiry, interrupted views and no-anchor cancellation passed. 336 authored thumb-pad samples across six roles, both hand tiers, two object types and landscape/portrait showed a maximum projected pad error below 1 mm. A conservative assumed bounding sphere around the known prop dimensions had at least 39.6 mm below-frustum clearance at removal in the tested poses. The pad is a joint-space contact approximation, not a measurement of every skinned triangle. The existing 18 focused grip/contact/handling/inspection and observer tests passed.

The new view clock can finish slightly later than the server-side gesture for a delayed award; remote presentation still follows the authoritative phase. The player can use other actions at the original server times. A fresh non-pickup action interrupts the local carry rather than delaying it. Severe camera cuts may omit the copy. This does not simulate physical hand/prop collision.

## Rendered review

[Full dossier](../previews/Pickup-v01626-Record.png) · [Full battery](../previews/Pickup-v01626-Battery-Full.png) · [Lite portrait dossier](../previews/Pickup-v01626-Record-Portrait.png) · [Lite portrait battery](../previews/Pickup-v01626-Battery-Portrait.png). The controlled review uses the actual view-model hand meshes, dossier and battery models in a neutral shelf scene. The 24 selected poses show reach, first award, lift, inspection, partial descent and return. The world camera turns during the carry. Every sampled frame passed the single-source/held-copy visibility assertions with no shader/page errors. These are staged poses, not full gameplay captures or a physical-device performance measurement. Sleeve gaps and small finger-surface intersections can still occur at oblique grips.

## Build and multiplayer

Clean extraction of 0.16.25 plus the revised sources: npm ci, production build and all **325 Node tests** passed; the updated conservative prop-bound check also passed separately. The optional hotel MCP verifier passed for 37 placements and 14 props. Rig geometry and exported model assets were not modified; normalized hand weights and both mesh tiers are covered by the grip tests. The existing Vite large-chunk advisory remains.

The six-client room smoke and dedicated five- and six-client contested pickup tests passed. In the latter, the delayed observer matched the authoritative award in 20 samples per room with 40/120 ms observer delay and ±12 ms jitter, confirming one owner. The injected RTT checks at 0/80/160/240 ms passed. Eight isolated rooms and 44 simulated clients processed 18,800 inputs in 18.24 seconds; rejoin, isolation and final-input acknowledgement passed (input-to-ack p95 55.1 ms). These are scripted loopback clients, not measured physical-network or human playtest results.

## Production browser verification

Two selected existing Playwright hold journeys passed against the production build: Full desktop dossier (hold, turn, release, retain one award, 1.9 minutes) and Lite portrait battery (touch-emulated hold, release, retain one charge, 57.5 seconds). See [Full gameplay](../previews/Pickup-v01626-Gameplay-Full.png) and [Lite portrait gameplay](../previews/Pickup-v01626-Gameplay-Portrait.png). The Full run uses the supplemental 480×320 software-rendering profile with extended expectations; Lite uses a 393×820 touch-emulated viewport and reduced motion. The whole Playwright suite was not rerun. Real devices and human multiplayer still require testing.
