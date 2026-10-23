import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // @ffmpeg-installer/ffmpeg's index.js does a dynamic `require()` to pick
  // the platform binary package — Next's bundler can't statically resolve
  // that and fails the build (D-046). Opting it out of bundling falls back
  // to native Node `require`, which handles it fine.
  serverExternalPackages: ["@ffmpeg-installer/ffmpeg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
