# Chromium verification and gameplay capture

The production client is version 0.16.39. The clips use the real lobby, keyboard controls, five Hard bots and Lite graphics. Each source frame advances the browser animation clock by 80 ms. The game runs its ordinary 40 ms simulation steps. Faster or slower hardware can change the exact frame on which an interaction occurs. The recordings omit audio and cut away parts of the route. Their playback speed is independent of rendering throughput.

## Run locally

Use Node 24 and run `npm ci` and `npm run build` from the repository root. The usual Playwright route is `npx playwright install chromium`. An installed Chromium executable can also be selected with `CHROMIUM_PATH`.

On Linux x64 the optional runner below provides a pinned headless Chromium and SwiftShader when the browser download is unavailable. It extracts the executable into a temporary directory for each command. The game server and players do not require these packages.

```sh
npm ci --prefix tools/browser --ignore-scripts
node tools/browser/run.mjs test tests/showcase.spec.js tests/bots.spec.js tests/localLobby.spec.js tests/debrief.spec.js
node tools/browser/run.mjs test --config=playwright.hosted.config.js
node tools/browser/run.mjs capture lobby
node tools/browser/run.mjs capture investigator
node tools/browser/run.mjs capture silencer
```

The capture tool starts a disposable loopback server. Frames go to `previews/frames/release` or the directory in `FRAMES`. The room code in the screenshot was temporary. Review the frames before choosing edit points. The published cuts used these FFmpeg settings from the frame folder.

```sh
ffmpeg -framerate 25/2 -i investigator%03d.jpg -vf 'trim=start_frame=32:end_frame=113,setpts=PTS-STARTPTS,format=yuv420p' -c:v libx264 -crf 19 -movflags +faststart investigator.mp4
ffmpeg -framerate 25/2 -i silencer%03d.jpg -vf "select='lte(n,54)+gte(n,94)',setpts=N/(12.5*TB),format=yuv420p" -c:v libx264 -crf 21 -movflags +faststart silencer.mp4
```

## Scope

The production checks covered bot match setup, capture, rematch, multiplayer bot fill, guest synchronization, lobby invitation, debrief and export, and the production capture journey. The hosted checks covered HTTPS player access, sign-out, admin separation and room closure. A 393 × 852 viewport was checked for horizontal overflow. This is emulation. No physical phone or GPU benchmark was performed.

The focused Node checks exercise directional and blackout sight, sound cues, escape routes, complete objective runs, mixed rosters, reconnect and integrity enforcement. Browser recordings show selected encounters only. The complete historical Playwright suite was outside this targeted run.
