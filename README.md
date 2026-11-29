# Goat Ride Adventure
An N64-inspired goat riding adventure through farms, jungles, deserts, cities, and mountains.
Powered by Fairies Dreams & Fantasy Arcade.

Experience the elegance of riding a giant white poodle through Ghana and New Kinxton City.

## How to Run (Source Code)

1.  Extract the ZIP file.
2.  Open a terminal in the extracted folder.
3.  Install dependencies:
    ```bash
    npm install
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```
5.  Open your browser to the URL shown in the terminal (usually `http://localhost:3000`).

## How to Host (Production Build)

The compiled `Goat_Ride_Adventure/` production bundle contains:

- `index.html` (`<title>Goat Ride Adventure</title>`, `<meta name="keywords" content="Goat, Ride, Adventure">`)
- `Assets/index.html`
- `Assets/JS/index.js` & `Assets/JS/index.html`
- `Assets/CSS/style.css` & `Assets/CSS/index.html`

The build is configured with `base: './'` and relative links, so it works seamlessly when hosted in subdirectories such as `/Arcade/Goat_Ride_Adventure`.

## Automated Builds, cPanel Deployment & YAML Syntax

This project includes automated GitHub Actions workflows and a cPanel deployment manifest configured for:

- **Server Repository Path:** `/home/fairiesd/repositories/Goat_Ride_Adventure`
- **Live Deployment Path:** `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure`

Key configuration files:

- `.cpanel.yml` & `scripts/cpanel-deploy.sh`: Deploys a verified non-empty production bundle into `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure` with `YAML::Syck`-safe syntax and strict zero-overwrite checks (preserving `.htaccess`, `.well-known/`, and `cgi-bin/` and excluding internal shields).
- `.github/workflows/build-and-deploy.yml`: Runs `npm run lint` and `npm run build`, verifies non-empty `dist/` output, publishes a clean `production-build` branch for cPanel Git pull (recommended branch to track in cPanel), and optionally syncs via SSH secrets (`CPANEL_SSH_HOST`, `CPANEL_SSH_USER`, `CPANEL_SSH_KEY`, optional `CPANEL_SSH_PORT`).
- `.github/workflows/yaml-lint.yml`: Validates YAML syntax, `scripts/cpanel-deploy.sh` POSIX shell syntax, `AGENTS.md`/`public/AGENTS.md` anti-zeroing shields, tab-free 2-space indentation, and required cPanel paths.
- `.github/workflows/README.md`: Full syntax reference and local verification commands for keeping `.yml` files error-free.

## Licensing

This work is licensed under a [Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/).
The source code is licensed under the [GNU General Public License v3.0](https://www.gnu.org/licenses/gpl-3.0.html).

