import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react()],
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
});
