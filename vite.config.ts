/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { checkDeployment } from './src/lib/checkDeployment.ts';
import vercel from './vercel.json' with { type: 'json' };

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '');
  // Sur Vercel seulement : mieux vaut un déploiement refusé qu'une app où la connexion ne marche pas.
  if (command === 'build' && env.VERCEL) {
    const problems = checkDeployment(env, JSON.stringify(vercel));
    if (problems.length > 0) throw new Error(`Déploiement arrêté :\n- ${problems.join('\n- ')}`);
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // L'utilisateur choisit quand recharger : une saisie en cours n'est jamais perdue.
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'Mallet',
          short_name: 'Mallet',
          description: 'Mes finances personnelles',
          lang: 'fr-CA',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#F4F4F4',
          background_color: '#F4F4F4',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,woff2}'],
          // Les pages de connexion de Firebase doivent toujours venir du réseau.
          navigateFallbackDenylist: [/^\/__\//],
        },
      }),
    ],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
