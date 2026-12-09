import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, Plugin} from 'vite';

// LINT.IfChange(aistudio_media_plugin)
function aistudioMediaPlugin(): Plugin {
  return {
    name: 'vite-plugin-aistudio-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.startsWith('/assets/aistudio/')) {
          const rawPath = req.url.split('?')[0].split('#')[0];
          try {
            const decodedPath = decodeURIComponent(rawPath);
            const relativePath = decodedPath.replace(/^\//, '');
            const aistudioDir = path.resolve(
              __dirname,
              'public',
              'assets',
              'aistudio',
            );
            const filePath = path.resolve(__dirname, 'public', relativePath);
            if (
              filePath.startsWith(aistudioDir + path.sep) &&
              fs.existsSync(filePath) &&
              fs.statSync(filePath).isFile()
            ) {
              const ext = path.extname(filePath).toLowerCase();
              const mimeMap: Record<string, string> = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.gif': 'image/gif',
                '.webp': 'image/webp',
                '.svg': 'image/svg+xml',
                '.bmp': 'image/bmp',
                '.ico': 'image/x-icon',
                '.mp4': 'video/mp4',
                '.webm': 'video/webm',
                '.ogv': 'video/ogg',
                '.mp3': 'audio/mpeg',
                '.wav': 'audio/wav',
                '.ogg': 'audio/ogg',
                '.pdf': 'application/pdf',
              };
              res.setHeader(
                'Content-Type',
                mimeMap[ext] || 'application/octet-stream',
              );
              res.setHeader('Cache-Control', 'no-cache');
              fs.createReadStream(filePath).pipe(res);
              return;
            }
          } catch {
            // Fall through if URI decoding or file access fails
          }
        }
        next();
      });
    },
  };
}
// LINT.ThenChange(//depot/google3/java/com/google/alkali/boq/makersuite/applet_dev_service/templates/initializers/react_theme/vite.config.ts:aistudio_media_plugin)

function extensionDistPlugin(): Plugin {
  return {
    name: 'vite-plugin-extension-dists',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      const publicManifestPath = path.resolve(__dirname, 'public', 'manifest.json');
      if (!fs.existsSync(publicManifestPath)) return;

      const baseManifest = JSON.parse(fs.readFileSync(publicManifestPath, 'utf-8'));

      const sharedManifest = {
        ...baseManifest,
        options_ui: baseManifest.options_ui || {
          page: 'index.html',
          open_in_tab: true,
        },
      };

      const targets: Array<{ dirName: string; manifest: Record<string, unknown> }> = [
        {
          dirName: 'chrome-dist',
          manifest: (() => {
            const { browser_specific_settings: _ignored, ...chromeManifest } = sharedManifest;
            return {
              ...chromeManifest,
              background: {
                service_worker: 'background.js',
              },
            };
          })(),
        },
        {
          dirName: 'firefox-dist',
          manifest: {
            ...sharedManifest,
            background: {
              scripts: ['background.js'],
            },
            browser_specific_settings: {
              ...(sharedManifest.browser_specific_settings || {}),
              gecko: {
                id: 'cross-browser-bookmarks@local.addon',
                strict_min_version: '109.0',
                ...(sharedManifest.browser_specific_settings?.gecko || {}),
                data_collection_permissions: {
                  required: ['none'],
                },
              },
            },
          },
        },
      ];

      for (const target of targets) {
        const targetDir = path.resolve(__dirname, target.dirName);
        fs.rmSync(targetDir, { recursive: true, force: true });
        fs.cpSync(distDir, targetDir, { recursive: true });

        const studioAssetsDir = path.join(targetDir, 'assets', 'aistudio');
        if (fs.existsSync(studioAssetsDir)) {
          fs.rmSync(studioAssetsDir, { recursive: true, force: true });
        }

        fs.writeFileSync(
          path.join(targetDir, 'manifest.json'),
          JSON.stringify(target.manifest, null, 2) + '\n',
          'utf-8'
        );
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), aistudioMediaPlugin(), extensionDistPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          popup: path.resolve(__dirname, 'popup.html'),
        },
      },
    },
  };
});
