# Deploy NOIR for a private game over the internet

NOIR is a stateful Node WebSocket game, not a static site. Use one always-on process. The included deployment exposes only Caddy on ports 80 and 443; Caddy obtains and renews public HTTPS certificates and forwards WSS connections to the private Node service. No database or third-party game API is required for the intended private groups.

## 1. Prerequisites

- A Linux host with Docker Engine and Docker Compose v2, adequate CPU/RAM and an assigned public IP.
- A domain or subdomain you control; point its DNS A/AAAA records at the host. Open TCP 80 and 443 in your firewall (UDP 443 is optional for HTTP/3).
- A random host key. Keep it private and generate guest links in the lobby. Never commit keys or TLS private material.

## 2. Setup

From the repository root:

```sh
umask 077
openssl rand -hex 32 > deploy/access-key.txt
# Compose's file-backed secret preserves the host file permissions.
# Ensure UID 1000 (the non-root Node container user) can read the file.
sudo chown 1000:1000 deploy/access-key.txt
sudo chmod 400 deploy/access-key.txt
export NOIR_DOMAIN=noir.example.com
docker compose -f deploy/compose.yaml config
docker compose -f deploy/compose.yaml up -d --build
docker compose -f deploy/compose.yaml ps
```

Use your real domain without a scheme or path. Do not expose the Node port 3000 to the internet. Read the group key from the protected file and send it directly to trusted players. Caddy keeps its certificate data in named volumes. Avoid deleting those volumes during normal updates.

The included example has a 1 GiB memory limit, 2 CPU limit, admission ceilings of eight rooms and 48 seats, and a health check. These are conservative starting configuration choices, **not a verified hosting capacity**. Adjust only after measuring your server. Node runs as a non-root user; the game service has no published port. The optional detailed health endpoint is blocked by Caddy.

## 3. Validate a live deployment

```sh
curl --fail https://noir.example.com/health
docker compose -f deploy/compose.yaml logs --tail=100
```

The response should be `{"ok":true}`. On two devices using separate networks, open the HTTPS address; an unauthenticated visitor should see the access-key form. Sign in on one, create a room, select **Create guest link** and **Copy invite link**. Open that link on the other device, select **Join room**, start the round, test movement and a short disconnect, and verify the seat resumes. Test a wrong key and an unexpected origin. Then check a six-person human round and phone/desktop performance using [PLAYTEST.md](PLAYTEST.md). Never share session cookies, logs with tokens, or access keys in a public issue.

## 4. Updates and recovery

Schedule downtime before restarting: the game deliberately keeps active match state and sign-in sessions in memory. Update the checkout, rerun the release tests, rebuild the containers, and verify HTTPS and two real devices again. The server gives connected players a restart notice. Rotating the shared key requires replacing the file and restarting Node; all previous sessions and rounds end. Revert to a known-good Git commit and rebuild if necessary.

To stop: `docker compose -f deploy/compose.yaml down` (do not add `-v` during routine shutdown).

## Alternative: Render

[render.yaml](../render.yaml) describes one paid Docker web service. Render terminates HTTPS and forwards WebSockets, so Caddy is not used. This configuration has not yet been exercised on a live Render deployment.

1. In the Render Dashboard create a Blueprint from this repository. It asks for `NOIR_PUBLIC_ORIGIN` and `NOIR_ACCESS_KEY`. Generate the key with `openssl rand -hex 32`.
2. The expected origin is `https://noir-hollow-hotel.onrender.com`. Render may add a suffix if the name is taken. If the assigned address differs, correct `NOIR_PUBLIC_ORIGIN` and redeploy; until then the game answers 421. Use the custom domain instead if you add one. Only one origin works at a time.
3. Move the service into your chosen Render project in the Dashboard if needed, then run the live checks in section 3.

Keep one instance. Automatic deploys are off because a restart ends active rounds and sign-in sessions; deploy manually between sessions. Connection and sign-in rate limits use the TCP peer address, so players arriving through Render's proxy may share one allowance. The room and seat ceilings are starting values, not a measured capacity for the plan.

## Alternative: native TLS

Given an existing certificate and private key (PEM, matching the public origin), use the source server after `npm ci && npm run build` or the bundled launcher. Supply the following environment variables via a protected service manager configuration:

```text
NOIR_PUBLIC_ORIGIN=https://noir.example.com
NOIR_ACCESS_KEY_FILE=/protected/noir-key.txt
NOIR_TLS_CERT_FILE=/protected/fullchain.pem
NOIR_TLS_KEY_FILE=/protected/privkey.pem
NOIR_BIND_HOST=127.0.0.1
PORT=3443
```

The origin must match the actual public address including non-standard port if applicable. Arrange traffic forwarding from the public address to the listener, or explicitly bind the intended interface; set filesystem permissions and manage certificate renewal/restart yourself. For your own TLS-terminating reverse proxy omit the two TLS-file variables, keep Node on a private interface, preserve the original HTTPS Host header and forward WebSocket upgrades. Use an explicit HTTPS origin. Do not assume forwarded headers are trusted identity.

See [qualification and operator handoff](QUALIFICATION.md) for repeatable CI, resource measurements, rollback and key rotation.

The optional [administrator console](ADMIN.md) uses its own password and session; enable it through deploy/admin.compose.yaml only if needed.

## Local verification commands

```sh
npm ci
npm run portable
npm test
npm run test:hosted
npm run test:latency
npm run test:rooms:auto
npm run test:routes
NOIR_PURSUIT=1 npm run test:routes
SOAK=1 npm run test:stress
npx playwright install chromium
npm run test:hosted:browser
npm run test:browser
```

The hosted transport test generates temporary loopback certificates with OpenSSL and verifies them as its own CA; the browser-only harness accepts that temporary self-signed certificate. Do not disable certificate verification for real users. The release reports distinguish local TLS testing from external deployment. No hosting provider, DNS record, account, public certificate or public URL is provisioned by the repository, and GitHub Pages alone cannot host its WebSocket server.

Reference: [Caddy reverse proxy quick-start](https://caddyserver.com/docs/quick-starts/reverse-proxy), [OWASP WebSocket security guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).
