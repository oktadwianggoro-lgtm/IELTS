import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  // Relatif: Capacitor menyajikan file dari folder assets APK.
  base: "./",
  plugins: [preact(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    // Android System WebView selalu Chromium terbaru via Play Store; minSdk 26.
    target: "chrome100",
    cssMinify: true,
    assetsInlineLimit: 8192,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 200,
  },
  server: { port: 5300 },
});
