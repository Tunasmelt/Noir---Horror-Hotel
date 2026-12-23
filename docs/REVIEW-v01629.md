# NOIR 0.16.29 · Inspection and portable hosting

## What changed

The practice toolbar and status card covered the dossier on a 480 × 320 screen. During inspection the toolbar now keeps Sound and Leave visible. A compact lamp reading replaces the normal objective panel. The note appears as a legible caption as well as on the model. The practice selectors stay mounted so the chosen location and hands survive release. Touch controls keep their positions.

A captured drag has one owner. A rapid turn is limited to eight radians per second with at most 40 ms of catch-up per frame. Reduced motion follows the drag directly. Release freezes the angle before stow. The dossier sits farther from the lens and battery magnification depends on aspect ratio. The rendered grip, insert and supporting hand share one transform. These changes leave match rules, aim during active inspection and award ownership intact.

The portable package includes the built client, production server, licenses, quick start and a group test guide. It runs with Node 22.12+ and requires no dependency download. The launcher lists local IPv4 options when available. It starts even when the host cannot enumerate interfaces. The lobby warns against sharing a localhost URL across devices.

## Verification

See reports/v01629 for the logs and browser captures.

- The prior build passed 336 tests. This version passed 338 tests, including a second run after a clean dependency installation. Vite verified 14 props and retained the large Three.js chunk warning. The optional scene inventory verified 37 placements and 14 props.
- Two new tests cover pointer ownership, interruption, release, reduced motion and camera stability, plus 2,310 held poses across two objects and five aspect ratios. The projection test checks eight bounding corners per pose. It does not model every skin vertex or device safe area.
- Five and six scripted clients recovered three files, used the radio and escaped through the west and east exits. Both routes also completed under scripted pursuit with a courtyard capture. Additional socket tests covered guest rooms, basement power, service passages, the foyer shutter, rescue and contested pickups.
- The extended six-seat smoke test exercised the bundled server. Injected 0, 80, 160 and 240 ms round trips passed. A separate 18-second exercise connected 44 clients across eight rooms and verified isolation, rejoin and acknowledgements. These measurements describe local scripted traffic.
- A clean extraction of the play ZIP served a desktop host and a touch-emulated guest. The guest joined by code and left. The launcher was run with Node on Linux. The Windows command file and automatic network address discovery on a physical host remain unverified.

- Three production browser journeys passed. Full 480 × 320 kept one award, the lamp switch state and Evidence practice after release. Lite 393 × 820 with touch and reduced motion kept one battery award at 72%. A separate guest joined and left by code.

## Release limits

The two quality settings use the existing separate first-person depth pass. Some scenery and cuff intersections remain possible. Hardware performance, real Wi-Fi reliability and human balance remain open. The browser checks target selected flows in software Chromium. The full browser suite was not rerun. No external host is provisioned. Follow [the playtest guide](PLAYTEST.md) before signing off on 1.0.
