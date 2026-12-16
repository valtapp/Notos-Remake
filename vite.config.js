import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { copyFileSync } from "node:fs";
import { resolve } from "node:path";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

/** Copie index.html vers 404.html pour que les routes directes marchent sur GitHub Pages. */
function spaFallback() {
  return {
    name: "spa-fallback-404",
    apply: "build",
    closeBundle() {
      const dist = resolve(rootDir, "dist");
      copyFileSync(resolve(dist, "index.html"), resolve(dist, "404.html"));
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/Notos-Remake/" : "/",
  plugins: [react(), spaFallback()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  css: { postcss: { plugins: [] } },
  server: {
    host: "0.0.0.0",
    port: 3001,
    allowedHosts: [
      "pv-1713b0bf5eb7-agent37-15e79d7c-7414-4441-805d-1ac41ce30c45.freebuff.site",
      "utcrkbf24r-3001.agent37.app",
      "localhost",
      "127.0.0.1",
    ],
  },
  preview: {
    host: "0.0.0.0",
    port: 3001,
    allowedHosts: [
      "pv-1713b0bf5eb7-agent37-15e79d7c-7414-4441-805d-1ac41ce30c45.freebuff.site",
      "utcrkbf24r-3001.agent37.app",
      "localhost",
      "127.0.0.1",
    ],
  },
}));
