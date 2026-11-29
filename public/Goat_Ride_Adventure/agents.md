# Directory Protection & Anti-Pruning Policy

- **PERMANENT PROTECTION**: `public/Goat_Ride_Adventure/`, its `Assets/` subdirectories, and its shield files are permanently protected against deletion, pruning, stubbing, zeroing out, or unverified overwrites.
- **BUNDLE INTEGRITY MANDATE**: All deployments read from this directory only after passing non-stub byte threshold checks (`index.js >= 100 KB`, `vendor.js >= 50 KB`, `style.css >= 10 KB`).
