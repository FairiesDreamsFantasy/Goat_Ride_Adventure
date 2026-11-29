# `public/Goat_Ride_Adventure/` Production Bundle & Anti-Zeroing Policy

1. **Zero-Tolerance Against Zeroing Out & Pruning:**
   - This directory, its `Assets/` subdirectories, and its shield files are permanently protected against deletion, pruning, stubbing, simplification, refactoring, zeroing out, or unverified overwrites.
   - This directory stores the compiled production bundle for `Goat_Ride_Adventure/` on `main` so cPanel Git™ Version Control can deploy directly without requiring Node.js/`npm` on shared hosting.
   - Never truncate, empty, stub, or delete `index.html`, `Assets/index.html`, `Assets/JS/index.js`, `Assets/JS/vendor.js`, `Assets/JS/index.html`, `Assets/CSS/style.css`, or `Assets/CSS/index.html`.
2. **Bundle Integrity Mandate:**
   - All deployments read from this directory only after passing non-stub byte threshold checks (`index.js >= 100 KB`, `vendor.js >= 50 KB`, `style.css >= 10 KB`) and root `index.html`-only `keywords` checks.
3. **Automated Build Sync (`vite.config.ts`):**
   - During `npm run build` (`vite build`), Vite verifies the compiled `dist/` bundle is non-stub before mirroring `index.html` and `Assets/` into `public/Goat_Ride_Adventure/` and strips `Goat_Ride_Adventure/` and shield files out of `dist/` so no recursive nesting occurs.
