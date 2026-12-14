# Salesbook: commands

Copy-paste commands for running the project locally and deploying the API.
PowerShell commands run on the Windows laptop, bash commands on the VPS. Start every laptop block from the
project folder (`C:\Users\sanja\OneDrive\Desktop\project`).

If PowerShell says `bun : The term 'bun' is not recognized`, run this first in that window:

```powershell
$env:PATH = "$env:USERPROFILE\.bun\bin;$env:PATH"
```

---

## 1. Run locally

### API (on the laptop, port 3000)

```powershell
cd apps/api
bun run dev
```

- It's ready when it prints `API listening on http://localhost:3000`. Check http://localhost:3000/health → `{"ok":true}`.
- It restarts by itself when you save a file. Stop it with **Ctrl+C**.
- Settings come from `apps/api/.env`.
- From the project folder, `bun run dev:api` does the same.

### Mobile app in MuMu (Expo Go)

Start MuMu first, then in a **new** PowerShell window:

```powershell
adb connect 127.0.0.1:16416
cd apps/mobile
bun x expo start --android --go --clear
```

- It uses `apps/mobile/.env.development`. Its API address `http://10.0.2.2:3000` is how MuMu reaches the API on the
  laptop, so start the API first (above).
- `--go` opens the app in Expo Go. Without it, Expo looks for the Salesbook (dev) app, which MuMu doesn't have.
- `--clear` empties Expo's cache. Use it after changing `.env` files or when something looks stale.
- After code changes, the app reloads by itself. Press **r** in the Expo window to reload by hand.
- Printing doesn't work in Expo Go or MuMu: they have no Bluetooth. Use the dev build on a phone for that (below).

**Use the live server instead of the laptop API.** This lasts only for that PowerShell window; open a new window to
go back:

```powershell
$env:EXPO_PUBLIC_API_URL = "https://api.salesbook.buildnweb.in"
bun x expo start --android --go --clear
```

### Mobile app on your phone (dev build, needed for printing)

**Once, or whenever native code changes** (new native library, `modules/receipt-printer`, app icon, permissions).
This builds in the cloud and takes 20–40 minutes:

```powershell
cd apps/mobile
$env:EAS_SKIP_AUTO_FINGERPRINT=1; npx eas-cli@latest build -p android --profile development
```

Install it from the link or QR code at the end. It appears as **Salesbook (dev)**, next to the normal app.

**Every time you work on the phone** (phone and laptop on the same Wi-Fi):

```powershell
cd apps/mobile
$env:EXPO_PUBLIC_API_URL = "https://api.salesbook.buildnweb.in"
bun x expo start --dev-client
```

Scan the QR code shown in the PowerShell window with the phone; it opens in **Salesbook (dev)**.
The phone can't use `10.0.2.2` (that address only works in MuMu), so point it at the live server as above.

### Build the APK (release app)

```powershell
cd apps/mobile
$env:EAS_SKIP_AUTO_FINGERPRINT=1; npx eas-cli@latest build -p android --profile apk
```

It uses `apps/mobile/.env.production` (live server). Install the APK over the old one; you stay signed in.

---

## 2. Deploy API changes (laptop → Docker Hub → VPS)

### Step 1: Check the code (laptop)

```powershell
cd apps/api
bun run typecheck
bun test
```

Both must pass before you deploy.

### Step 2: Update the database (laptop, only if `schema.prisma` or migrations changed)

```powershell
cd apps/api
bun run db:migrate
```

- This applies new migrations to the live Supabase database, using `DIRECT_URL` from `apps/api/.env`.
- Do this **before** deploying the new image: new code expects the new tables and columns.
- Migrations should only add things (new tables, nullable columns), so the server still running the old image
  keeps working in between.

### Step 3: Build and push the image (laptop, Docker Desktop must be running)

```powershell
docker login -u sanjay0701
$tag = Get-Date -Format "yyyyMMdd-HHmm"
docker build --platform linux/amd64 -f apps/api/Dockerfile -t sanjay0701/salesbook-api:latest -t sanjay0701/salesbook-api:$tag .
docker push --all-tags sanjay0701/salesbook-api
```

- `docker login` is needed once per laptop. Use a Docker Hub access token with **Read & Write** permission as the
  password.
- `--platform linux/amd64` matters: the VPS is x86_64.
- Each build gets two tags: `latest` (what the VPS runs) and a dated one such as `20261214-2130`, kept so you can
  roll back.
- The image never contains `.env` files or secrets (see `.dockerignore`). The VPS supplies them when the container
  starts.
- Keep the Docker Hub repository **private**.

### Step 4: Update the server (VPS)

```bash
ssh root@<vps-ip>
cd /opt/salesbook
docker compose pull
docker compose up -d
sleep 5; docker logs salesbook-api --tail 20
curl -s https://api.salesbook.buildnweb.in/health; echo
```

- `pull` downloads the new image, and `up -d` swaps the container (a second or two of downtime).
- The logs should show `API listening on http://localhost:3000`, and the last line should print `{"ok":true}`.
- The VPS's `docker login` (read-only token) is needed once; it is already done.

Optional, frees disk space by deleting images no container uses:

```bash
docker image prune -f
```

### Roll back to an earlier version (VPS)

Find the dated tag you want on Docker Hub (or `docker images sanjay0701/salesbook-api` on the VPS). Then:

```bash
cd /opt/salesbook
sed -i 's|salesbook-api:.*|salesbook-api:20261214-2130|' docker-compose.yml   # the tag you want
docker compose pull && docker compose up -d
```

To go back to normal updates later, set the image line back to `salesbook-api:latest`.

---

## 3. Server reference (VPS)

| What | Command |
|---|---|
| Watch live logs | `docker logs -f salesbook-api` (Ctrl+C to stop watching) |
| Is it running? | `docker ps --filter name=salesbook-api` |
| Restart | `cd /opt/salesbook && docker compose restart` |
| After editing `/opt/salesbook/.env` | `cd /opt/salesbook && docker compose up -d --force-recreate` (`restart` keeps the old values) |
| After editing the Caddyfile | `caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy` |

How it fits together:

- `/opt/salesbook/docker-compose.yml` has `env_file: .env`, so Compose reads `/opt/salesbook/.env` and passes the
  values into the container as environment variables.
- The API listens on `127.0.0.1:8100` (from `HOST_PORT`), only on the VPS itself.
- Caddy serves it at `https://api.salesbook.buildnweb.in`, with HTTPS.

---

## 4. Common errors

| Error | Fix |
|---|---|
| `bun : The term 'bun' is not recognized` | Run the `$env:PATH = ...` line at the top of this file. |
| `Script not found "dev:api"` | `dev:api` only works from the project folder. In `apps/api`, use `bun run dev`. |
| `cannot connect to 127.0.0.1:16416 ... refused` | MuMu isn't running, or uses another port: check MuMu's ADB port in its settings. |
| `No development build (com.salesbook.app) ... is installed` | Add `--go` to use Expo Go, or install the dev build on the device. |
| `EINVAL: invalid argument, readlink ...` | OneDrive made a file "online-only". `apps/mobile/metro.config.js` already skips `apps/api`; if it happens in another folder, move the project out of OneDrive (e.g. `C:\dev\salesbook`). |
| `Cannot find module ...` inside `node_modules` | OneDrive dropped package files. Reinstall from the project folder: `bun install --backend=copyfile`. |
| Push fails with `insufficient scopes` | The laptop's Docker Hub token is read-only. Log in again with a **Read & Write** token. |
| VPS `pull access denied` | Run `docker login -u sanjay0701` on the VPS (read-only token). |
| API exits with `Invalid environment` | A value in the `.env` it uses is missing or wrong; the message names it. |
