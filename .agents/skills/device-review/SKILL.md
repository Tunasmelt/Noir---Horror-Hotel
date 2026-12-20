---
name: device-review
description: Check NOIR Lite resolution, HUD and touch interaction on small displays.
---
Run node --test tests/budget.test.js and the production browser suite. Verify a long press, second-finger drag, release and a muted desk bell, then rotate the screen. Read docs/DEVICE.md for the controlled hardware route. Keep real phone results separate from emulated Chromium results and simulated timing samples. Do not extrapolate desktop software rendering speed to phones.
