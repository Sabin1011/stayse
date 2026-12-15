import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    visualizer({
      filename: "dist/bundle-analysis.html",
      template: "sunburst",
      gzipSize: true,
      brotliSize: true,
      open: false,
    }),
  ],

  server: {
    proxy: {
      "/api": {
        target: "http://localhost:80",
        changeOrigin: true,
      },
    },
  },
});