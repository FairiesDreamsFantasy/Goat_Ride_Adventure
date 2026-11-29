# `public/Goat_Ride_Adventure/` Production Bundle & Anti-Zeroing Policy

1. **Zero-Tolerance Against Zeroing Out:**
   - This directory stores the compiled production bundle for `Goat_Ride_Adventure/` on `main` so cPanel Git™ Version Control can deploy directly without requiring Node.js/`npm` on shared hosting.
   - Never truncate, empty, stub, or delete `index.html`, `Assets/index.html`, `Assets/JS/index.js`, `Assets/JS/vendor.js`, `Assets/JS/index.html`, `Assets/CSS/style.css`, or `Assets/CSS/index.html`.
2. **Automated Build Sync (`vite.config.ts`):**
   - During `npm run build` (`vite build`), Vite verifies the compiled `dist/` bundle is non-stub before mirroring `index.html` and `Assets/` into `public/Goat_Ride_Adventure/` and strips `Goat_Ride_Adventure/` and shield files out of `dist/` so no recursive nesting occurs.
