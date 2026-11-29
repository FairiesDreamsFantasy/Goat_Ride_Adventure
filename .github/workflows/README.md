# YAML Syntax & Deployment Reference (`.github/workflows` & `.cpanel.yml`)

This guide tracks the **exact, error-free YAML syntax rules** and **non-destructive deployment safeguards** required for automating builds and cPanel deployments of **Goat Ride Adventure**.

---

## 1. Server Path Distinction (Never Confuse These Two Paths)

| Purpose | Server Path | Notes |
| --- | --- | --- |
| **Server Git Repository** | `/home/fairiesd/repositories/Goat_Ride_Adventure` | cPanel Git™ Version Control clone directory where `.cpanel.yml` and checked-out files reside. |
| **Live Web Deployment Path** | `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure` | Public HTTP document directory served to players (`DEPLOYPATH`). Never run destructive deletes here. |

---

## 2. Proper YAML Syntax Rules (Mandatory)

1. **Always start top-level manifests with `---`:** Both `.cpanel.yml` and `.github/workflows/*.yml` begin cleanly with the YAML document start marker `---`.
2. **2-space indentation only — ZERO tabs:** YAML forbids `\t` tab characters. Use 2 spaces per nesting level.
3. **Avoid unquoted `: ` (colon + space) in scalar values:**
   - In `.cpanel.yml` `tasks:`, an unquoted `- echo "Error: missing"` causes YAML parsers (`YAML::Syck` / `PyYAML`) to interpret `Error:` as a nested key-value mapping and fail deployment.
   - Always avoid `: ` inside plain shell command strings under `tasks:` or wrap the entire command in valid quotes.
4. **Always quote `${{ ... }}` expressions or sensitive strings in GitHub Actions:**
   - Wrap expressions inside `env:` blocks (e.g. `CPANEL_SSH_HOST: "${{ secrets.CPANEL_SSH_HOST }}"`) so multiline keys or empty strings never break YAML parsing.
5. **Prevent zeroing out / blank overwrites:**
   - Never run deployment steps unless `dist/index.html`, `dist/Assets/index.html`, `dist/Assets/JS/index.js`, `dist/Assets/JS/index.html`, `dist/Assets/CSS/style.css`, and `dist/Assets/CSS/index.html` exist (`-s` non-zero byte check) and `index.html` references `Assets/JS/index.js` (preventing raw Vite dev `/index.html` from overwriting the compiled bundle).
   - Never run `rm -rf "$DEPLOYPATH/*"` or `rsync --delete` directly against `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure`, and always preserve `.htaccess`, `.well-known/`, and `cgi-bin/`.

---

## 3. Files & Workflow Architecture

### `.cpanel.yml` & `scripts/cpanel-deploy.sh`
```yaml
---
deployment:
  tasks:
    - /bin/sh scripts/cpanel-deploy.sh /home/fairiesd/repositories/Goat_Ride_Adventure /home/fairiesd/public_html/Arcade/Goat_Ride_Adventure
```
- Keeps `.cpanel.yml` pure and Perl `YAML::Syck`-safe (no embedded colons, multiline quotes, or split `export` environment assumptions).
- Checks for an existing verified production bundle in this exact precedence order:
  1. `$REPOPATH/dist/` (prebuilt `dist/` folder inside `/home/fairiesd/repositories/Goat_Ride_Adventure`)
  2. `./dist/` (relative `dist/` folder)
  3. `./` (when tracking the `production-build` branch containing `index.html`, `Assets/index.html`, `Assets/JS/index.js`, `Assets/JS/index.html`, `Assets/CSS/style.css`, and `Assets/CSS/index.html`)
  4. `npm ci --prefer-offline && npm run build` (probing standard cPanel Node paths `/opt/cpanel/ea-nodejs*/bin` and `$HOME/nodevenv/*/*/bin` if available)
- Aborts with non-zero exit code **before** touching `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure` if any required file is missing or empty, and never copies `.cpanel.yml`, `scripts/`, `agents.md`, or `AGENTS.md` into the live web directory.
- **Note on cPanel `"Last Deployed: Not Available"`:** cPanel displays `"Not Available"` until the tracked repository branch contains `.cpanel.yml` + `scripts/cpanel-deploy.sh` and a deployable bundle (recommended: track the `production-build` branch in cPanel Git™ Version Control and click **Deploy HEAD Commit**).

### `.github/workflows/build-and-deploy.yml`
1. **`validate-and-build`**: Runs `npm ci`, `npm run lint` (`tsc --noEmit`), `npm run build` (`vite build`), verifies `dist/index.html`, `dist/Assets/index.html`, `dist/Assets/JS/index.js`, `dist/Assets/JS/index.html`, `dist/Assets/CSS/style.css`, and `dist/Assets/CSS/index.html` are non-empty, confirms `dist/agents.md` and `dist/AGENTS.md` are excluded, confirms `<title>Goat Ride Adventure</title>` and `<meta name="keywords" content="Goat, Ride, Adventure"`, and uploads the `goat-ride-adventure-dist` artifact.
2. **`publish-production-branch`**: Atomically packages the verified `dist/` bundle + `.cpanel.yml` + `scripts/cpanel-deploy.sh` cleanly at the root of the `production-build` branch (without duplicating `dist/`) so cPanel Git™ Version Control can deploy immediately without needing Node.js on shared hosting.
3. **`deploy-cpanel-ssh`** *(optional)*: If `CPANEL_SSH_HOST`, `CPANEL_SSH_USER`, and `CPANEL_SSH_KEY` (plus optional `CPANEL_SSH_PORT`) secrets are configured in GitHub, stages `dist/` cleanly into `/home/fairiesd/repositories/Goat_Ride_Adventure/.staging_dist` and syncs non-destructively into `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure`.

### `.github/workflows/yaml-lint.yml`
- Automatically runs on any change to `.cpanel.yml` or `.github/workflows/**` to reject empty/zeroed files, missing `AGENTS.md`/`public/AGENTS.md`/`public/agents.md`, invalid shell syntax in `scripts/cpanel-deploy.sh`, tab characters, unsafe `: ` sequences in `.cpanel.yml`, invalid YAML syntax, missing `deployment.tasks`, or mismatched server paths.

---

## 4. Local Syntax Verification Command

Run before committing changes to `.cpanel.yml`, `scripts/`, or `.github/workflows/`:

```bash
sh -n scripts/cpanel-deploy.sh && \
npx --yes js-yaml .cpanel.yml >/dev/null && \
npx --yes js-yaml .github/workflows/build-and-deploy.yml >/dev/null && \
npx --yes js-yaml .github/workflows/yaml-lint.yml >/dev/null && \
echo "ALL_YAML_AND_SHELL_FILES_VALID"
```
