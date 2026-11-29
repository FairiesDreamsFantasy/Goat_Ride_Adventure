# `public/` Bundle Template & Anti-Zeroing-Out Protections

1. **Zero-Tolerance Against Zeroing Out:**
   - Do NOT truncate, empty, or overwrite `public/` or the `Goat_Ride_Adventure/` production bundle template with blank files or stub placeholders.
2. **Production Bundle Output Contract (`Goat_Ride_Adventure/`):**
   - `index.html` (`<title>Goat Ride Adventure</title>`, `<meta name="keywords" content="Goat, Ride, Adventure" />`, relative `./` base links)
   - `Assets/index.html`
   - `Assets/JS/index.js` & `Assets/JS/index.html`
   - `Assets/CSS/style.css` & `Assets/CSS/index.html`
3. **Clean Separation of Shields vs. Deployed Artifacts:**
   - `public/AGENTS.md` and `public/agents.md` remain permanently inside `public/` in source control to protect the directory against pruning or zeroing out.
   - `vite.config.ts` strips copied shield files (`agents.md`, `AGENTS.md`) out of `dist/` during `closeBundle` so production `dist/` and live cPanel deployments remain clean without weakening source protection.
