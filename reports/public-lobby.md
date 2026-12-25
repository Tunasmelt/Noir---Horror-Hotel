# Public lobby verification

This supersedes the guest-pass flow. The game opens without player credentials. A six-character code or an invite URL containing that code grants room entry while the lobby is open. Anyone who receives a forwarded code can join. The optional operator dashboard still requires its separate password.

- 402 unit tests passed, including origin checks, anonymous browser continuity, seat recovery and operator authorization.
- Three hosted Chromium checks covered opening a bot match, joining from two phone-sized browser contexts by link and code, and password-protected operator controls.
- Two local Chromium checks covered disconnect recovery in a match and manual LAN code entry.
- Both HTTPS builds passed six-player WebSocket checks. The source server had the legacy player key configured and the portable build had no key. The portable six-client smoke test passed.

Tests used local servers and emulated viewports. Public Render deployment, physical phones and external networks were not tested.
