# `public/` Bundle Template & Anti-Zeroing-Out Protections

1. **Zero-Tolerance Against Zeroing Out & Pruning:**
   - Do NOT truncate, empty, delete, prune, stub, simplify, refactor, or overwrite `public/` or the `Goat_Ride_Adventure/` production bundle template with blank files or stub placeholders.
2. **Production Bundle Output Contract (`Goat_Ride_Adventure/`):**
   - `index.html` (`<title>Goat Ride Adventure</title>`, `<meta name="keywords" content="Goat, Ride, Adventure">`, relative `./` base links)
   - `Assets/index.html` (noindex guard without `keywords` meta)
   - `Assets/JS/index.js`, `Assets/JS/vendor.js`, & `Assets/JS/index.html`
   - `Assets/CSS/style.css` & `Assets/CSS/index.html`
3. **Tracked Compiled Production Bundle (`public/Goat_Ride_Adventure/`):**
   - `public/Goat_Ride_Adventure/` houses the synchronized compiled production bundle (`index.html` + `Assets/`) on `main` for direct cPanel Git™ deployment without requiring server-side `npm`.
   - Protected directly by uppercase `public/Goat_Ride_Adventure/AGENTS.md` (no lowercase `agents.md` file collisions).
4. **Clean Separation of Shields vs. Deployed Artifacts:**
   - `public/AGENTS.md` and `public/Goat_Ride_Adventure/AGENTS.md` remain in `public/` in source control to protect the bundle template and compiled output against zeroing out.
   - `vite.config.ts` strips copied shield files, uploaded `assets/aistudio` files, and recursive `Goat_Ride_Adventure/` copies out of `dist/` during `closeBundle` before mirroring verified `dist/` outputs back into `public/Goat_Ride_Adventure/`.
