# NOIR 0.16.32 · Round debrief

The next release is a private playtest build. It is aimed at making the first human multiplayer sessions measurable without asking players to capture development diagnostics.

## Player problem and acceptance checks

Previous rounds returned to the lobby with a short winner or interruption message. The detailed totals were available only when local performance recording was enabled. The host then had to transcribe the results into the standalone session log.

The results lobby now shows the original group size, server-confirmed winner or interruption, elapsed simulation time (minutes and seconds), records out of three, rooftop transmission, escaped investigators, captures and rescues. The remaining seats see the same aggregate result. If someone leaves, the original seat count and interrupted status remain distinct from the current lobby count. A new lobby joiner does not receive the old round's debrief. Practice and ongoing rounds have no debrief. The host can still start a new round or leave.

The Download round JSON button exports an explicit, versioned, anonymous team summary, independent of the optional performance report. It contains no seat IDs, invite code, reconnect token, device identifier, coordinates or complete snapshot. It is downloaded locally; there is no automatic transmission or persistence. The host can select the export in [the offline group log](Session.html). Import validates the schema and bounded values, fills the form, and requires the host to explicitly add the round after choosing the route and assessment. Invalid imports do not append or alter existing entries.

[Player guide](PLAYTEST.md) · [Previous graphics and controls review](REVIEW-v01631.md)

## Verification

- Production browser build and portable-server generation succeeded. The existing large Three.js chunk warning remains.
- A fresh offline dependency install could not complete because the local npm cache lacks one package. The dependency versions are unchanged, and checks used the previous release's installed dependencies. See [install details](../reports/v01632/install.txt).
- All 350 deterministic Node tests passed. They check the two result classes, original seat count, omission of identifiers, post-round joiner, elapsed clock and version consistency. The real socket test also checks the debrief after a reconnect expiry.
- Five focused production-browser scenarios passed, including real server interruption during preparation. They cover the 393 × 820 phone result, 640 × 400 winner result, JSON content and import validation, host restart control, new guest isolation, and ordinary lobby joins. The [phone screenshot](../reports/v01632/debrief-phone.png) uses synthetic room data.
- The extended two-browser movement/reconnect/leave journey passed in 3.1 minutes with software rendering; it verified a real interrupted-round debrief on returning to the lobby.
- The six-client injected latency suite passed at 0, 80, 160 and 240 ms round-trip. The torch consensus took 268 ms in the highest-delay case. These are controlled loopback conditions.
- The six-client room smoke exercise and optional hotel-tool inventory verification passed. No collision, movement, rendering, match-rule or network-protocol behavior changed.

See [release evidence](../reports/v01632).

## Remaining work

The debrief remains only until the next round or leave; download before restarting. The separate offline group log still loses unsaved entries on reload. A player who has already disconnected or left cannot retrieve the round's report without asking a remaining participant. This release does not implement server-wide persistent match history, matchmaking, analytics transmission or physical-device benchmarks.

Real Android and desktop hardware, actual network conditions and a human five- or six-person game remain required for release-candidate status. See the previous review for the performance and hardware caveats. The browser checks use simulated participants and software rendering; they cannot establish game balance. The complete historical browser suite was not rerun, only the six targeted browser scenarios.
