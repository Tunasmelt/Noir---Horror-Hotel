# NOIR 0.16.38 · Server-authoritative multiplayer bot fill

This release extends [0.16.37](REVIEW-v01637.md) while preserving local solo AI, private multiplayer, character assets and the password-protected administrator console.

- Hosts can enable Fill empty seats with bots and select Easy/Normal/Hard in the lobby. The setting is synchronized to guests, off by default, and editable only between rounds. One to six humans can start a full six-actor round with the setting enabled. With it off, legacy two-to-six-human rooms work as before.
- The server allocates internal bot actors to missing seats at round start, uses the shared AI controller and the ordinary 25 Hz gameplay rules, and includes the marked actors in the shared authoritative snapshot. Stable rosters rotate all humans through the six roles on rematch, including Silencer.
- Human seats alone own connections, tokens and readiness. Humans may join the lobby before the round, but not displace an AI actor midway. Preparation, operator pauses and reconnect grace freeze AI too. A permanent departure interrupts the round; rematch fills the newly empty seats.
- The admin dashboard and optional aggregate health expose AI occupancy separately from humans. A global AI ceiling (default 30, or five times room limit if smaller) bounds allocation; a capacity refusal leaves the lobby intact. See [BOTS.md](BOTS.md) and [SERVER.md](SERVER.md).
- Mixed debriefs identify AI count and mode; the human-only group playtest log excludes them.

## Verification

See [reports/v01638](../reports/v01638) for the local release results. All 386 deterministic and socket tests passed. The deterministic suite and mixed-room socket tests cover host authorization, packet validation, every seat count, stable role rotation, actual AI motion, human-only readiness, disconnect/resume, operator pause, capacity release, anonymous debriefs and a full objective simulation using server-style actor IDs. The production build, portable server, six-human smoke and authenticated HTTPS rematch passed. All four latency scenarios (0/80/160/240 ms) passed. A six-room loopback load probe began with 30 bots, retained valid isolated rosters, and remaining active rounds ran at 24.35 Hz over the 20-second window; this probe overlapped part of the latency run.

## Remaining qualification

Chromium is unavailable here, so the new multiplayer bot-fill browser journey was defined and listed but could not start. Fresh installation is blocked by an uncached dependency; existing locked dependencies were reused. AI is scripted, and real human/device playtests, visual animation review, long-term production host capacity and public deployment remain outstanding. The AI cap is not a guarantee of throughput on another host.
