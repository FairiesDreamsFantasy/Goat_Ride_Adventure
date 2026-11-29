import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';

function createDirectoryGuardHtml(relativeRootHref: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Goat Ride Adventure</title>
    <meta name="keywords" content="Goat, Ride, Adventure" />
    <meta http-equiv="refresh" content="0; url=${relativeRootHref}" />
  </head>
  <body>
    <p><a href="${relativeRootHref}">Return to Goat Ride Adventure</a></p>
  </body>
</html>
`;
}

function goatBundleStructurePlugin(): Plugin {
  let resolvedOutDir = 'dist';
  return {
    name: 'goat-bundle-structure-guards',
    configResolved(config) {
      resolvedOutDir = config.build.outDir || 'dist';
    },
    closeBundle() {
      const guardSpecs: Array<{ dirSegments: string[]; relativeRootHref: string }> = [
        { dirSegments: ['Assets'], relativeRootHref: '../index.html' },
        { dirSegments: ['Assets', 'JS'], relativeRootHref: '../../index.html' },
        { dirSegments: ['Assets', 'CSS'], relativeRootHref: '../../index.html' },
      ];

      for (const spec of guardSpecs) {
        const targetDir = path.resolve(__dirname, resolvedOutDir, ...spec.dirSegments);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(
          path.join(targetDir, 'index.html'),
          createDirectoryGuardHtml(spec.relativeRootHref),
          'utf-8'
        );
      }

      for (const shieldFile of ['agents.md', 'AGENTS.md']) {
        const copiedShieldPath = path.resolve(__dirname, resolvedOutDir, shieldFile);
        if (fs.existsSync(copiedShieldPath)) {
          fs.rmSync(copiedShieldPath, { force: true });
        }
      }

      const copiedRecursiveBundleDir = path.resolve(__dirname, resolvedOutDir, 'Goat_Ride_Adventure');
      if (fs.existsSync(copiedRecursiveBundleDir)) {
        fs.rmSync(copiedRecursiveBundleDir, { recursive: true, force: true });
      }

      const copiedAiStudioDir = path.resolve(__dirname, resolvedOutDir, 'assets', 'aistudio');
      if (fs.existsSync(copiedAiStudioDir)) {
        fs.rmSync(copiedAiStudioDir, { recursive: true, force: true });
        const copiedAssetsLowerDir = path.resolve(__dirname, resolvedOutDir, 'assets');
        if (fs.existsSync(copiedAssetsLowerDir) && fs.readdirSync(copiedAssetsLowerDir).length === 0) {
          fs.rmdirSync(copiedAssetsLowerDir);
        }
      }

      // Sync verified compiled bundle into public/Goat_Ride_Adventure/ (guarded against stubs/zeroing)
      const distRoot = path.resolve(__dirname, resolvedOutDir);
      const distIndex = path.join(distRoot, 'index.html');
      const distEntryJs = path.join(distRoot, 'Assets', 'JS', 'index.js');
      const distVendorJs = path.join(distRoot, 'Assets', 'JS', 'vendor.js');
      const distStyleCss = path.join(distRoot, 'Assets', 'CSS', 'style.css');
      const hasValidCompiledBundle =
        fs.existsSync(distIndex) &&
        fs.statSync(distIndex).size >= 500 &&
        fs.existsSync(distEntryJs) &&
        fs.statSync(distEntryJs).size >= 100000 &&
        fs.existsSync(distVendorJs) &&
        fs.statSync(distVendorJs).size >= 50000 &&
        fs.existsSync(distStyleCss) &&
        fs.statSync(distStyleCss).size >= 10000;

      if (hasValidCompiledBundle) {
        const publicBundleDir = path.resolve(__dirname, 'public', 'Goat_Ride_Adventure');
        const publicBundleAssetsDir = path.join(publicBundleDir, 'Assets');
        fs.mkdirSync(publicBundleDir, { recursive: true });
        fs.rmSync(publicBundleAssetsDir, { recursive: true, force: true });
        fs.cpSync(path.join(distRoot, 'Assets'), publicBundleAssetsDir, { recursive: true });
        fs.copyFileSync(distIndex, path.join(publicBundleDir, 'index.html'));
      }
    },
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss(), goatBundleStructurePlugin()],
    base: './',
    define: {
    },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          entryFileNames: 'Assets/JS/index.js',
          chunkFileNames: 'Assets/JS/[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'Assets/CSS/style.css';
            }
            return 'Assets/[name][extname]';
          },
          manualChunks: {
            'vendor': ['react', 'react-dom', 'motion', 'lucide-react'],
          }
        }
      }
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
