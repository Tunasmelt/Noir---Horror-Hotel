# NOIR · Private administrator console

The operator dashboard is **optional and disabled by default**. There is no preset password and no admin button in the public lobby. Open `/admin` directly on the running server only after configuring an administrator password. The password is separate from the private-group player access key.

## Enable on the host computer

From the source checkout or portable game folder, generate a strong random secret file in a protected directory outside Git. On Linux/macOS:

```sh
umask 077
mkdir -p "$HOME/.noir"
openssl rand -hex 32 > "$HOME/.noir/admin-password.txt"
export NOIR_ADMIN_PASSWORD_FILE="$HOME/.noir/admin-password.txt"
node play.mjs
```

Read that file locally to sign in. Open `http://localhost:3000/admin` on the **host machine**. The default LAN server continues to serve ordinary games to other devices, but its unencrypted admin routes accept only a direct loopback connection with a local Host header. Do not forward these routes through a LAN or public reverse proxy.

On Windows PowerShell:

```powershell
$dir = Join-Path $HOME ".noir"
New-Item -ItemType Directory -Force $dir | Out-Null
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })
$file = Join-Path $dir "admin-password.txt"
Set-Content -Path $file -Value $secret -Encoding ascii -NoNewline
$env:NOIR_ADMIN_PASSWORD_FILE = $file
node play.mjs
```

Use the same environment settings with `npm start` after `npm run build`. The password file must be readable by the server process and protected from other users. Alternatively set `NOIR_ADMIN_PASSWORD` in a trusted service manager; exactly one of the two settings is allowed. Secrets must have 24–512 characters and must not equal the game access key. Never put passwords in source code, invite URLs, client storage, screenshots, or Git.

## Hosted HTTPS deployment

With the existing player-group hosting configuration from [DEPLOY.md](DEPLOY.md), supply the separate admin password file and open `https://YOUR_DOMAIN/admin`. The configured public HTTPS origin and Host must match. Do not expose unencrypted Node directly or trust arbitrary forwarded headers.

For the optional Docker Compose override, generate a **separate** secret:

```sh
umask 077
openssl rand -hex 32 > deploy/admin-password.txt
sudo chown 1000:1000 deploy/admin-password.txt
sudo chmod 400 deploy/admin-password.txt
docker compose -f deploy/compose.yaml -f deploy/admin.compose.yaml config --quiet
docker compose -f deploy/compose.yaml -f deploy/admin.compose.yaml up -d --build
```

Use the real `NOIR_DOMAIN` and existing group access file as in DEPLOY.md. Both secret filenames are ignored by Git and excluded from the Docker build context. To disable administration, remove the password settings and override, then restart. Rotating the password requires replacing the secret and restarting; all sessions and in-memory rounds end.

## Dashboard features

- Server overview: rooms, active rounds, connected and reserved seats, admission limits, uptime, process resident/heap memory and connection counters.
- Active AI actor count and capacity, with clearly marked bot roles (bots have no connected or reserved socket seat).
- Room list: code, preparation/playing/paused/reconnecting/ended status, remaining time, records/radio state and ephemeral seat roles/host indicators.
- Pause/resume a round: freezes the simulation and clears queued player inputs; reconnect reservations still expire normally.
- End a round: interrupts it without awarding either side a win; connected seats can start a new round.
- Remove a seat: revokes that seat without a reconnect window, interrupting an active round. Close room disconnects all seats and releases capacity.
- Pause/resume new room creation without closing existing rooms or blocking joins to them. Recent actions are recorded in a bounded in-memory audit history. A page refresh does not repeat an action.
- Sign out invalidates the current admin session. Sessions automatically expire after four hours, and restart revokes all sessions.

Every state-changing operation is checked on the server, not just in the browser. Password comparison uses fixed-size digests and time-safe comparison, rate-limited login, a bounded session table, random session tokens stored in HTTP-only SameSite=Strict cookies (Secure over HTTPS), same-origin POST checks, no-cache responses, and a nonce-based content security policy. The player access cookie never authorizes admin routes and vice versa. No passwords, reconnect tokens, IP addresses or raw player coordinates are returned by the dashboard API. Destructive controls require confirmation.

This is an operator console for the existing private, single-process game, not a persistent player/account system. It has no permanent bans, billing, password reset service, remote shell or match-state cheats. It has not undergone an independent security audit. Host access, TLS, access-file protection and monitoring remain the operator's responsibility.
