import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'SuiviMoon';
const base = isGitHubPages ? `/${repoName}/` : '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['paw-icon.svg'],
      manifest: {
        name: 'Carnet de Santé & Suivi Animalier',
        short_name: 'Carnet Animal',
        description:
          'Suivi de santé, croissance, vaccins et éducation pour vos animaux de compagnie.',
        theme_color: '#1B6B5C',
        background_color: '#FAF8F5',
        display: 'standalone',
        start_url: base,
        scope: base,
        lang: 'fr',
        icons: [
          {
            src: 'paw-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
});
