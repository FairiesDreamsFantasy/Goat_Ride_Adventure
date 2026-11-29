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
    - export REPOPATH=/home/fairiesd/repositories/Goat_Ride_Adventure
    - export DEPLOYPATH=/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure
    - /bin/sh scripts/cpanel-deploy.sh "$REPOPATH" "$DEPLOYPATH"
```
- Follows official cPanel `Guide to Git™ — Deployment` structure (`export DEPLOYPATH=...`) while staying 100% Perl `YAML::Syck`-safe (zero `: `, zero tabs, zero wildcards `*`).
- Checks for an existing verified, non-stub production bundle in strict precedence order:
  1. `$REPOPATH/dist/` (prebuilt `dist/` folder inside `/home/fairiesd/repositories/Goat_Ride_Adventure`)
  2. `$REPOPATH/public/Goat_Ride_Adventure/` (compiled bundle tracked directly on `main`—allows zero-Node cPanel deployment!)
  3. `$REPOPATH/` (if tracking the `production-build` branch)
  4. `npm ci --prefer-offline || npm install --no-package-lock` + `npm run build` (probing `ea-nodejs*`, `alt-nodejs*`, `nodevenv`, `nvm`, and `volta` paths without modifying `package-lock.json` or dirtying the working tree)
- Enforces strict non-stub byte size checks (`index.html >= 500 B`, `Assets/JS/index.js >= 100 KB`, `Assets/JS/vendor.js >= 50 KB`, `Assets/CSS/style.css >= 10 KB`, plus relative `./Assets/` link and metadata checks) before syncing cleanly into `$DEPLOYPATH/Assets/` (`rsync --delete` scoped to `Assets/` so stale folders like `Assets/Game_Workings/` are purged while `.htaccess`, `.well-known/`, and `cgi-bin/` stay untouched).

### `.github/workflows/build-and-deploy.yml`
1. **`validate-and-build`**: Runs `npm ci`, `npm run lint`, `npm run build` (which also updates `public/Goat_Ride_Adventure/`), enforces real byte-size thresholds (`index.js >= 100 KB`, `vendor.js >= 50 KB`, `style.css >= 10 KB`) on both `dist/` and `public/Goat_Ride_Adventure/`, confirms `dist/agents.md`, `dist/AGENTS.md`, `dist/assets/aistudio`, and `dist/Goat_Ride_Adventure` are excluded, and uploads `goat-ride-adventure-dist`.
2. **`sync-main-bundle`**: Automatically keeps `public/Goat_Ride_Adventure/` compiled and committed on `main` (`[skip ci]`) whenever source changes are pushed to `main`.
3. **`publish-production-branch`**: Packages verified `dist/` + `.cpanel.yml` + `scripts/cpanel-deploy.sh` cleanly onto `production-build`.
4. **`deploy-cpanel-ssh`** *(optional)*: Uses `CPANEL_SSH_HOST`, `CPANEL_SSH_USER`, and `CPANEL_SSH_KEY` (optional `CPANEL_SSH_PORT`) to sync `Assets/` cleanly (`--delete`) and `index.html` into `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure`.

### `.github/workflows/yaml-lint.yml`
- Uses Node 22 + `js-yaml` (eliminating missing system `PyYAML` dependency risks) to verify zero tabs, non-zero files, `AGENTS.md`/`public/AGENTS.md`/`public/agents.md`/`public/Goat_Ride_Adventure/AGENTS.md`/`public/Goat_Ride_Adventure/agents.md` shields, `sh -n scripts/cpanel-deploy.sh`, zero `: ` sequences in `.cpanel.yml`, and official `export REPOPATH` / `export DEPLOYPATH` paths.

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
