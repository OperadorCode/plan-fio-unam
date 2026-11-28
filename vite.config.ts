/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: [
        "favicon.png",
        "apple-touch-icon.png",
        "pwa-icon.svg",
        "pwa-192x192.png",
        "pwa-512x512.png",
        "theme-init.js",
      ],
      manifest: {
        name: "Planificador FIO (UNaM)",
        short_name: "Planificador FIO",
        description:
          "Planificador académico autónomo para estudiantes de la Facultad de Ingeniería de Oberá (UNaM).",
        lang: "es-AR",
        theme_color: "#1e40af",
        background_color: "#ffffff",
        display: "standalone",
        scope: "./",
        start_url: "./",
        orientation: "portrait-primary",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
          {
            src: "pwa-icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
          {
            src: "favicon.png",
            sizes: "64x64",
            type: "image/png",
            purpose: "any",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp}"],
        globIgnores: [
          "**/flow-*.js",
          "**/motion-*.js",
          "**/CareerMap-*.js",
          "**/TransitionDashboard-*.js",
          "**/EquivalenciesView-*.js",
          "**/Calendar-*.js",
          "**/ExamPlanner-*.js",
          "**/*creditos2025*.js",
          "**/*equivalencias*.js",
          "**/backupSchema-*.js",
        ],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.*\.(?:js|css)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "lazy-chunks-cache",
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 180,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("reactflow") || id.includes("@reactflow")) {
              return "flow";
            }
            if (id.includes("framer-motion")) {
              return "motion";
            }
            if (
              id.includes("/react/") ||
              id.includes("/react-dom/") ||
              id.includes("\\react\\") ||
              id.includes("\\react-dom\\") ||
              id.includes("scheduler") ||
              id.includes("zustand")
            ) {
              return "vendor";
            }
          }
        },
      },
    },
  },
  test: {
    environment: "jsdom",
  },
});
