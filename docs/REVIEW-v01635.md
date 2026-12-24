# NOIR 0.16.35 · Animation continuity and contact polish

This build retains the private multiplayer server and existing match rules from [0.16.34](REVIEW-v01634.md). Changes are presentation-side and do not change map collision, authoritative interaction timing, speed, stamina, role abilities or the network protocol.

## Changes

- Observer gestures no longer rewind when the delayed sample window catches up with a newly started action. Fixture, telephone, radio, breaker, timer, bell, panel, paired and item-award gestures share their current authoritative event clock. Buffered cosmetic gestures remain interpolated with monotonic progress. Cover releases and role/teleport discontinuities bypass stale samples.
- Cached remote character rigs clear blend state, foot locks, steering, gait, breathing, effort, facial and cloth state, and lamp tuck on re-entry, identity change or a discontinuous move. Ordinary continuous animation retains smoothing.
- Walk/sprint share stance locks, with a wider bounded horizontal correction envelope. A tight-posture envelope reduces secondary cloth/accessory movement in confined actions, while decorative free-wrist arcs now respect the existing conservative furniture clearance proxies without changing calibrated pickup or paired contact.

## Measurements

The deterministic contact report sums the travel of planted-foot intervals across six roles and three gait clips, not the slip of a single step. The raw 7,281 mm input total is unchanged; corrected travel falls from 1,701 mm in 0.16.34 to 976 mm (43% less residual travel). Representative corrected results: Medic Sprint 165 → 122 mm, Hacker Walk 367 → 279 mm, Journalist Sprint 114 → 70 mm, Detective Sneak 78 → 0 mm. This is not a claim of perfect foot locking.

The focused regression compares a previously sprinting cached rig to a freshly initialized rig on re-entry, across all twelve role/quality combinations: both feet, head, both hands, lamp and garment state. The compared joint positions are within the 5 mm test tolerance. It also checks monotonic gesture timing, cover/role cuts and the new motion-envelope/arc bounds.

## Verification

- All 370 Node tests passed, including six new animation polish regressions.
- Production Vite build and portable launcher generation passed (existing large Three.js chunk warning). The launcher contains only the server and is byte-identical to 0.16.34; rebuilt client assets are generated in the ignored dist directory.
- Six-player LAN smoke passed against the portable server, including sprint, vault and interactions across floors.
- Injected-latency six-client scenarios passed at 0, 80, 160 and 240 ms RTT, with torch consensus at 287 ms in the 240 ms case.
- Actual Full/Lite shoe placement passed 10,368 scans, with minimum reported floor clearance +1.57 mm across tested walk, sprint, crouch and limp.

## Remaining qualification

The original baked animation assets are unchanged. Raw sprint clips still have the previously measured small floor dip (around 3 mm); the existing first-person runtime floor correction addresses the tested local cases. The expanded IK reach envelope and clearance proxies are not a skin-mesh collision solver; residual foot drift, extreme wrist/finger/garment intersections and the subjective visual feel of transitions still need live visual review. Chromium is unavailable in this environment, so no new browser screenshots, video or human-device checks were performed. Private HTTPS deployment, real internet sessions, full-match endurance and five/six-person human balance testing remain open (see [release checklist](RELEASE-CHECKLIST.md)).
