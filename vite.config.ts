import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';

// Custom Vite server plugin to automate local publishing workflow in Admin Mode
function publishApiPlugin(): Plugin {
  return {
    name: 'publish-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/api/publish' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body);
              const { id, imageBase64, ...metadata } = payload;
              
              if (!id || !imageBase64) {
                throw new Error('Missing photo ID or image payload');
              }

              // 1. Save the high-resolution JPG image
              const panoramasDir = path.resolve('public/panoramas');
              if (!fs.existsSync(panoramasDir)) {
                fs.mkdirSync(panoramasDir, { recursive: true });
              }
              const buffer = Buffer.from(imageBase64, 'base64');
              fs.writeFileSync(path.join(panoramasDir, `${id}.jpg`), buffer);
              
              // 2. Load, update, and save the catalog JSON
              const catalogPath = path.resolve('public/catalog.json');
              let catalog = [];
              if (fs.existsSync(catalogPath)) {
                const catalogContent = fs.readFileSync(catalogPath, 'utf8').trim();
                if (catalogContent) {
                  catalog = JSON.parse(catalogContent);
                }
              }
              
              const newEntry = {
                id,
                ...metadata,
                panoramaUrl: `/panoramas/${id}.jpg`
              };
              
              // Filter out any existing entries with the same ID to avoid duplicates
              catalog = catalog.filter((item: any) => item.id !== id);
              catalog.push(newEntry);
              
              fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');
              console.log(`[API Publish] Successfully published photo static asset: /panoramas/${id}.jpg and updated catalog.json`);
              
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true }));
            } catch (err: any) {
              console.error('[API Publish Error]:', err);
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
            }
          });
        } else {
          next();
        }
      });
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    publishApiPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Insta360 Panoramic Vault',
        short_name: 'PanoVault',
        description: 'Host, view, and organize your 360-degree panoramic photos taken on Insta360 cameras.',
        theme_color: '#4E2C27',
        background_color: '#FFFFF0',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/([a-d]\.)?basemaps\.cartocdn\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cartodb-basemap-tiles',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ]
});
