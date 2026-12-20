# NOIR · The Hollow Hotel · 0.16.2

Game captures · [Field test instructions](DEVICE.md) · [Previous review](REVIEW-v0161.md)

## What changed

With a steady roster, the server shuffles seats and then rotates roles and spawn points through the whole group. A roster change starts a new rotation. Capture distances and movement speeds stay unchanged pending human playtests. Initial snapshots now include a neutral aim pitch.

Lite can reduce render resolution further under sustained load. The optional local report records frame intervals, area performance and input acknowledgement timing. It retains the original graphics setting when a player leaves a room.

## Verification

A clean install and production build succeeded. All 229 unit tests and five selected browser tests passed. Browser checks covered a two-player invitation and movement, the reception bell, kitchen passage, delayed hand loading and a local JSON export across phone rotation.

The extended test ran 44 scripted WebSocket clients across eight local rooms for 60.98 seconds. All clients moved and received final input acknowledgements. No snapshots crossed rooms. During a reconnect, a separate room maintained 24.53 updates per second. Across 65,796 inputs the test matched 64,416 timing samples. The 95th percentile was 41.9 ms. These clients ran on loopback without graphics. A separate latency test injected up to 240 ms round-trip delay.

## Rendering remains a risk

Chromium used software rendering for both short Lite captures. The phone-sized practice run averaged 7.9 FPS across five areas with a 183 ms 90th percentile frame interval. The six-seat room used one rendered client and five scripted peers. It averaged 1.6 FPS over 20 frames with a 700 ms 90th percentile interval. Both runs were too slow for comfortable play. These checks verify instrumentation and interaction only.

Measure sustained performance on physical phones and desktops over a full match. Test public network conditions and collect capture, rescue and escape outcomes with human groups before changing balance.
