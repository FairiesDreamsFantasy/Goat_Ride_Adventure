# Directory Protection & Anti-Pruning Policy

- **PERMANENT PROTECTION**: This `scripts/` directory, its deployment verification scripts (`cpanel-deploy.sh`), and all integrity files within it are permanently protected against deletion, pruning, stubbing, zeroing out, simplification, or arbitrary refactoring.
- **ZERO-OVERWRITE DEPLOYMENT RULE**: `cpanel-deploy.sh` must never copy raw dev files or empty artifacts into `/home/fairiesd/public_html/Arcade/Goat_Ride_Adventure` and must preserve `.htaccess`, `.well-known/`, and `cgi-bin/`.
